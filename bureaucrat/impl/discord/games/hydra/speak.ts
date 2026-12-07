import type { Client, TextBasedChannel } from 'discord.js';
import { listViews } from '../../../../engine/discord/views/query';
import { writable } from '../../../../engine/discord/views/threads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { listManagedThreads } from '../../../../drizzle/managed-threads';
import { getMouthpiece, upsertMouthpiece } from '../../../../drizzle/proxies';
import { listSeating } from '../../../../drizzle/seating';
import { listOpenWhispersOf } from '../../../../drizzle/whispers';
import type { Game } from '../../../../schema/core/games.sql';
import type { Participant } from '../../../../schema/core/people.sql';
import type { Seating } from '../../../../schema/core/seating.sql';
import { S } from '../../../../strings';
import { logger } from '../../../../utilities/logger';
import { displayNames } from '../../views/queue/members';
import { spawnByRoute } from '../create';
import { hydraMembers, hydrasOf, participantCalledPlain } from './names';
import { destinationsOf, type Destination } from './relay-rule';
import { HYDRA } from './rules';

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
    game.channel,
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

/** A hydra's own thread with the Storytellers, where its heads talk among themselves. */
export const denOf = async (client: Client, leadId: string): Promise<TextBasedChannel | null> => {
  const row = (await listThreadsOfParticipant(leadId)).find((t) => t.kind === 'ST thread');
  const thread = row ? await client.channels.fetch(String(row.thread)).catch(() => null) : null;
  if (!thread?.isSendable()) return null;
  await writable(thread);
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

export type Asked = { ok: true; den: bigint; prompt: bigint } | { ok: false; reason: 'no-den' };

/**
 * Posts the prompt a head replies to in order to speak in `destination`. A
 * real message, since an ephemeral one cannot be replied to, and in the den,
 * where the town never sees what was typed. The prompt for a destination is
 * always the newest: an older one is taken down so no reply goes unheard.
 */
export const askForReply = async (
  client: Client,
  game: GameRow,
  seat: SeatRow,
  principal: ParticipantRow,
  destination: bigint,
  replyTo: { message: string; url: string } | null = null,
): Promise<Asked> => {
  const den = await denOf(client, principal.id);
  if (!den || !('send' in den)) return { ok: false, reason: 'no-den' };

  const earlier = await getMouthpiece(seat.id, destination);
  const prompt = await den.send({
    content:
      S.proxies.mouthpiecePrompt(seat.nickname ?? HYDRA, `<#${destination}>`) +
      (replyTo ? `\n${S.proxies.mouthpieceReplying(replyTo.url)}` : ''),
    allowedMentions: { parse: [] },
  });
  await upsertMouthpiece({
    game: game.id,
    seat: seat.id,
    prompt: BigInt(prompt.id),
    destination,
    replyTo: replyTo ? BigInt(replyTo.message) : null,
  });

  if (earlier && 'messages' in den) await den.messages.delete(String(earlier.prompt)).catch(() => null);

  return { ok: true, den: BigInt(den.id), prompt: BigInt(prompt.id) };
};

/**
 * Every hydra of a running conjoined game has the Speak card pinned in its
 * den. Safe to call again: a seat that has its card is left alone.
 */
export const ensureDenCards = async (client: Client, game: GameRow): Promise<void> => {
  if (game.state !== 'running') return;
  if ((await getOrCreateGameSettings(game.id)).hydraVoice !== 'conjoined') return;

  const carded = new Set(
    (await listViews({ route: DEN_CARD, entityId: game.id })).map((view) => (view.state as { seat?: string })?.seat),
  );
  for (const row of await listSeating(game.id)) {
    if (row.heads.length === 0 || row.seat.player === null || carded.has(row.seat.id)) continue;
    try {
      const den = await denOf(client, row.seat.player);
      if (!den) continue;
      const card = await spawnByRoute(
        DEN_CARD,
        { client, channel: den },
        { entityId: game.id, ids: { gconfig: game.id }, visibility: 'public', state: { seat: row.seat.id } },
      );
      if (card?.message && 'messages' in den) await den.messages.pin(String(card.message)).catch(() => null);
    } catch (error) {
      logger.warn({ message: `Could not post the Speak card for seat ${row.seat.seat} of game ${game.id}.`, error });
    }
  }
};
