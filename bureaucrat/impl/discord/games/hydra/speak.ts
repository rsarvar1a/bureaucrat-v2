import {
  ChannelType,
  ThreadAutoArchiveDuration,
  type Client,
  type TextBasedChannel,
  type TextChannel,
} from 'discord.js';
import { listViews } from '../../../../engine/discord/views/query';
import { writable } from '../../../../engine/discord/views/threads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { insertManagedThread, listManagedThreads } from '../../../../drizzle/managed-threads';
import { getParticipant } from '../../../../drizzle/participants';
import { listMouthpiecesOfSeat, replaceMouthpiece } from '../../../../drizzle/proxies';
import { listSeating, updateSeat } from '../../../../drizzle/seating';
import { listOpenWhispersOf } from '../../../../drizzle/whispers';
import type { Game } from '../../../../schema/core/games.sql';
import type { Participant } from '../../../../schema/core/people.sql';
import type { Seating } from '../../../../schema/core/seating.sql';
import { logger } from '../../../../utilities/logger';
import { displayNames } from '../../views/queue/members';
import { spawnByRoute } from '../create';
import { repaint } from '../publish';
import { joinThreads } from '../membership';
import { hydraMembers, hydrasOf, participantCalledPlain } from './names';
import { destinationsOf, type Destination } from './relay-rule';
import { HYDRA, hydraModes, seatPersona, speaksAsSeat } from './rules';
import { townChannelOf } from './town';

type GameRow = typeof Game.$inferSelect;
type SeatRow = typeof Seating.$inferSelect;
type ParticipantRow = typeof Participant.$inferSelect;

export const DEN_CARD = 'ghydraden';
export const SAY_PANE = 'ghydrasay';

/** Everywhere a seat may speak as itself right now. A whisper is named for the others in it. */
export const destinationsFor = async (
  client: Client,
  game: GameRow,
  principal: ParticipantRow,
): Promise<Destination[]> => {
  const [threads, whispers, hydras] = await Promise.all([
    listManagedThreads(game.id, 'public'),
    listOpenWhispersOf(game.id, principal.id),
    hydrasOf(game.id),
  ]);
  const names = await displayNames(client, game.guild, [
    ...whispers.flatMap((w) => w.members.map((m) => m.participant.member)),
    ...hydraMembers(hydras),
  ]);
  const called = (member: bigint) => names[String(member)] ?? String(member);

  return destinationsOf(
    await townChannelOf(game),
    threads,
    whispers.map((w) => ({
      thread: w.thread.thread,
      label: w.members
        .filter((m) => m.participant.id !== principal.id)
        .map((m) => participantCalledPlain(hydras, m.participant, called))
        .join(', '),
    })),
  );
};

/**
 * A hydra's den: a private thread of its heads alone, where the bot's side
 * of speaking for it lives (the Speak card, which its heads reply to, and
 * what the bot has to tell it). Their thread with the Storytellers stays for
 * talk; nothing typed there is ever said aloud.
 */
export const denOf = async (client: Client, leadId: string): Promise<TextBasedChannel | null> => {
  const row = (await listThreadsOfParticipant(leadId)).find((t) => t.kind === 'den');
  const thread = row ? await client.channels.fetch(String(row.thread)).catch(() => null) : null;
  if (!thread?.isSendable()) return null;
  await writable(thread);
  return thread;
};

/** The den of a hydra, made if it has none: the lead is joined to it, and the heads and Backpackers come along. */
const ensureDen = async (
  client: Client,
  game: GameRow,
  seat: Pick<SeatRow, 'nickname'>,
  leadId: string,
): Promise<TextBasedChannel | null> => {
  const existing = await denOf(client, leadId);
  if (existing) return existing;

  const lead = await getParticipant(leadId);
  const channel = await client.channels.fetch(String(game.channel));
  if (!lead || !channel || !('threads' in channel)) return null;

  const thread = await (channel as TextChannel).threads.create({
    name: `Den - ${seat.nickname ?? HYDRA}`.slice(0, 100),
    type: ChannelType.PrivateThread,
    invitable: false,
    autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
    reason: `Game: ${game.name}`,
  });
  const row = await insertManagedThread({ game: game.id, kind: 'den', tag: lead.id, thread: BigInt(thread.id) });
  await joinThreads(client, lead, [row]);
  return thread;
};

/**
 * In a game that hides its splits nothing public may ping a hydra's heads,
 * so what concerns one is said in its own thread. `line` is given the
 * hydra's name; elsewhere (the heads are pinged like anyone) this does nothing.
 */
export const tellHydras = async (
  client: Client,
  game: GameRow,
  leadIds: string[],
  line: (hydra: string) => string,
): Promise<void> => {
  if (leadIds.length === 0) return;
  if ((await getOrCreateGameSettings(game.id)).hydraSplits !== 'hidden') return;
  const hydras = await hydrasOf(game.id);
  for (const leadId of leadIds) {
    const hydra = hydras.get(leadId);
    if (!hydra) continue;
    try {
      const den = await denOf(client, leadId);
      if (den?.isSendable()) {
        await den.send({ content: line(hydra.nickname ?? HYDRA), allowedMentions: { parse: [] } });
      }
    } catch (error) {
      logger.warn({ message: `Could not tell a hydra of game ${game.id} in its thread.`, error });
    }
  }
};

export type Target = { ok: true; den: bigint; card: bigint } | { ok: false; reason: 'no-den' };

/** The Speak card of a seat: the message its heads reply to. Null before the den has one. */
const cardOf = async (client: Client, game: GameRow, seat: Pick<SeatRow, 'id' | 'player'>) => {
  const den = seat.player ? await denOf(client, seat.player) : null;
  if (!den) return null;
  const card = (await listViews({ route: DEN_CARD, entityId: game.id })).find(
    (view) => (view.state as { seat?: string })?.seat === seat.id && view.channel === BigInt(den.id),
  );
  return card?.message ? { den: BigInt(den.id), card: card.message } : null;
};

/**
 * Where a hydra speaks when a head replies to its Speak card, and which
 * message there the next reply answers, if any. One target a hydra: setting
 * it again replaces it. The caller repaints the card (`repaintDens`).
 */
export const setTarget = async (
  client: Client,
  game: GameRow,
  seat: Pick<SeatRow, 'id' | 'player'>,
  destination: bigint,
  replyTo: string | null = null,
): Promise<Target> => {
  const found = await cardOf(client, game, seat);
  if (!found) return { ok: false, reason: 'no-den' };
  await replaceMouthpiece({
    game: game.id,
    seat: seat.id,
    prompt: found.card,
    destination,
    replyTo: replyTo ? BigInt(replyTo) : null,
  });
  return { ok: true, ...found };
};

/** The seat's current target, if it has one. */
export const targetOf = async (seatId: string) => (await listMouthpiecesOfSeat(seatId))[0];

export const repaintDens = (client: Client, game: GameRow): Promise<void> => repaint(client, DEN_CARD, game.id);

/**
 * Where splits are hidden every held seat is spoken for under a name, so one
 * without a name is given its number for one: the Storytellers rename it from
 * the seat's Heads pane.
 */
const namePersonas = async (gameId: string, splits: 'known' | 'hidden'): Promise<void> => {
  if (splits !== 'hidden') return;
  for (const row of await listSeating(gameId)) {
    if (row.seat.player !== null && !row.seat.nickname) {
      await updateSeat(row.seat.id, { nickname: seatPersona(row.seat.seat) });
    }
  }
};

/**
 * Every hydra of a running conjoined game has its den, with the Speak card
 * pinned in it. Safe to call again: a seat that has its card is left alone.
 */
export const ensureDenCards = async (client: Client, game: GameRow): Promise<void> => {
  if (game.state !== 'running') return;
  const settings = await getOrCreateGameSettings(game.id);
  if (hydraModes(settings).voice !== 'conjoined') return;
  await namePersonas(game.id, settings.hydraSplits);

  const cards = await listViews({ route: DEN_CARD, entityId: game.id });
  for (const row of await listSeating(game.id)) {
    if (row.seat.player === null || !speaksAsSeat(row.heads.length > 0, settings.hydraSplits)) continue;
    try {
      const den = await ensureDen(client, game, row.seat, row.seat.player);
      if (!den) continue;
      // A card anywhere else (the den was once the Storytellers' thread) does not count.
      const carded = cards.some(
        (view) => (view.state as { seat?: string })?.seat === row.seat.id && view.channel === BigInt(den.id),
      );
      if (carded) {
        // A card from before it took replies itself: it starts on the town square like a new one.
        if (!(await targetOf(row.seat.id))) await setTarget(client, game, row.seat, await townChannelOf(game));
        continue;
      }
      const card = await spawnByRoute(
        DEN_CARD,
        { client, channel: den },
        { entityId: game.id, ids: { gconfig: game.id }, visibility: 'public', state: { seat: row.seat.id } },
      );
      if (card?.message && 'messages' in den) await den.messages.pin(String(card.message)).catch(() => null);
      await setTarget(client, game, row.seat, await townChannelOf(game));
      await repaintDens(client, game);
    } catch (error) {
      logger.warn({ message: `Could not post the Speak card for seat ${row.seat.seat} of game ${game.id}.`, error });
    }
  }
};

/**
 * After the town moved between the game channel and its thread: a Speak card
 * that pointed at the one points at the other, so no hydra is left speaking
 * into the Storytellers' announcements or into a thread nobody reads.
 */
export const retargetTown = async (client: Client, game: GameRow): Promise<void> => {
  const town = await townChannelOf(game);
  const places = [game.channel, ...(await listManagedThreads(game.id, 'town')).map((t) => t.thread)];
  for (const row of await listSeating(game.id)) {
    const target = row.seat.player !== null ? await targetOf(row.seat.id) : undefined;
    if (target && target.destination !== town && places.includes(target.destination)) {
      await setTarget(client, game, row.seat, town);
    }
  }
  await repaintDens(client, game);
};
