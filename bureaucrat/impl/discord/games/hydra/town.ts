import { randomUUID } from 'node:crypto';
import { ChannelType, ThreadAutoArchiveDuration, type Client, type TextChannel } from 'discord.js';
import { writable } from '../../../../engine/discord/views/threads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { insertThreadMemberships, listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { insertManagedThread, listManagedThreads } from '../../../../drizzle/managed-threads';
import { listParticipants } from '../../../../drizzle/participants';
import { listSeating } from '../../../../drizzle/seating';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';
import { logger } from '../../../../utilities/logger';
import { joinThreads, type ManagedThreadRow, type ParticipantRow } from '../membership';
import { roleMentions, trackedRoles } from '../roles';
import { listBooths } from '../whispers/booths';
import { busyWhispering } from '../whispers/restrict';
import { boothTag, boothThreadName, boothsOf, parseBoothTag } from '../whispers/rules';
import { seatPersona, townThreads } from './rules';

type GameRow = typeof Game.$inferSelect;

/**
 * The town in threads: a game that hides its splits makes the game channel
 * awkward to talk in, since a head may not type there at all. With
 * `GameSettings.hydraTown` the town talks in a private thread instead, built
 * as a whisper between everyone is. Every seat, shared or not, has a booth
 * on the `town` thread where its members simply type, and the bot carries
 * speech, replies and reactions between them (`hydra/listen.ts`,
 * `hydra/reactions.ts`), each seat said under its name: with splits hidden a
 * seat played alone is a hydra of one. The thread itself is where the whole
 * of it is read: everyone is in it, and it is locked, so only the
 * Storytellers and the Kibitzers write there. A
 * seat's booth is locked while the seat is in a synchronous whisper
 * (`syncTownLock`). The game channel is left to the
 * Storytellers' announcements.
 */

export const TOWN_THREAD = 'Town Square';

/** The game's town thread while the town talks in threads; null otherwise, even if one was made earlier. */
export const townThreadOf = async (gameId: string): Promise<ManagedThreadRow | null> => {
  if (!townThreads(await getOrCreateGameSettings(gameId))) return null;
  return (await listManagedThreads(gameId, 'town'))[0] ?? null;
};

/** Where the town is spoken to: its thread, or the game channel. */
export const townChannelOf = async (game: Pick<GameRow, 'id' | 'channel'>): Promise<bigint> =>
  (await townThreadOf(game.id))?.thread ?? game.channel;

/** A seat's side of the town is shut while the seat is in a synchronous whisper, and open again after. */
export const syncTownLock = async (client: Client, game: GameRow, leadId: string): Promise<void> => {
  try {
    const main = await townThreadOf(game.id);
    const booth = main ? (await listBooths(game.id, main)).find((b) => b.tag === boothTag(main.id, leadId)) : null;
    const thread = booth ? await client.channels.fetch(String(booth.thread)).catch(() => null) : null;
    if (!thread?.isThread()) return;
    const busy = await busyWhispering(game.id, leadId);
    if (thread.locked === busy) return;
    await writable(thread);
    await thread.setLocked(busy, busy ? 'In a synchronous whisper' : 'Whisper over');
  } catch (error) {
    logger.warn({ message: `Could not lock or unlock a town booth of game ${game.id}.`, error });
  }
};

/**
 * The town thread and every seat's booth on it, with everyone in both: a
 * seat's members type in its booth and read the whole of it in the thread,
 * which is locked so that only the Storytellers and Kibitzers write there.
 * Safe to call again, and called whenever the table or the setting changes.
 *
 * The booths are made before the thread, so the thread reads above them (the
 * newest is listed first). A booth's tag names the thread's row, so that row's
 * id is chosen first; a call cut short leaves booths tagged for a thread that
 * is not there yet, and the next call takes the id up from them.
 *
 * Discord lets a server gain only so many threads at a time, so a big table's
 * first call waits the limit out.
 */
export const ensureTown = async (client: Client, game: GameRow): Promise<void> => {
  if (game.state !== 'running') return;
  if (!townThreads(await getOrCreateGameSettings(game.id))) return;

  const channel = (await client.channels.fetch(String(game.channel)).catch(() => null)) as TextChannel | null;
  if (!channel || !('threads' in channel)) return;
  const open = (name: string) =>
    channel.threads.create({
      name,
      type: ChannelType.PrivateThread,
      invitable: false,
      autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
      reason: `Game: ${game.name}`,
    });

  const [participants, seating, rows] = await Promise.all([
    listParticipants(game.id),
    listSeating(game.id),
    listManagedThreads(game.id),
  ]);
  let main = rows.find((row) => row.kind === 'town');
  const known = new Set(rows.map((row) => row.id));
  const allBooths = rows.filter((row) => row.kind === 'booth');
  const pending = allBooths.map((booth) => parseBoothTag(booth.tag)?.main).find((id) => id && !known.has(id));
  const mainId = main?.id ?? pending ?? randomUUID();
  const booths = boothsOf(allBooths, mainId);

  const sides: { lead: ParticipantRow; booth: ManagedThreadRow }[] = [];
  for (const row of seating) {
    const lead = participants.find((p) => p.id === row.seat.player);
    if (!lead) continue;
    try {
      const called = row.seat.nickname ?? seatPersona(row.seat.seat);
      const tag = boothTag(mainId, lead.id);
      let booth = booths.find((b) => b.tag === tag);
      const fresh = !booth;
      if (!booth) {
        const thread = await open(boothThreadName(called, TOWN_THREAD));
        booth = await insertManagedThread({ game: game.id, kind: 'booth', tag, thread: BigInt(thread.id) });
        await thread.send({ content: S.proxies.townBoothNote(called), allowedMentions: { parse: [] } });
      }
      // The heads and the Backpackers come with the lead.
      await joinThreads(client, lead, [booth]);
      sides.push({ lead, booth });
      if (fresh && main) await syncTownLock(client, game, lead.id);
    } catch (error) {
      logger.warn({ message: `Could not provide the town booth of seat ${row.seat.seat} in game ${game.id}.`, error });
    }
  }

  try {
    const fresh = !main;
    if (!main) {
      const thread = await open(TOWN_THREAD);
      main = await insertManagedThread({
        id: mainId,
        game: game.id,
        kind: 'town',
        tag: null,
        thread: BigInt(thread.id),
      });
      // A role mentioned in a thread brings its members in, as Start does for the public threads: one message seats
      // the whole game here. The rows are written for everyone it brought, since later calls and departures read them.
      const welcome = roleMentions(['Player', 'Storyteller', 'Kibitzer', 'Backpacker'], await trackedRoles(game.id));
      await thread.send({
        content: `${welcome.text.join(' ')} ${S.proxies.townNote}`,
        allowedMentions: { roles: welcome.ids },
      });
      await insertThreadMemberships(participants.map((p) => ({ game: game.id, thread: mainId, participant: p.id })));
    }
    const thread = await client.channels.fetch(String(main.thread)).catch(() => null);
    if (thread?.isThread()) {
      await writable(thread);
      // Read-only to the town: a locked thread takes messages only from those who manage threads, and the bot.
      if (!thread.locked) await thread.setLocked(true, 'The town reads here and speaks from its own threads');
    }
    // Every seat reads the whole of it here: all the players are in it, so its member list tells nothing. Whoever
    // was seated after the welcome is added on their own; a Storyteller or Kibitzer who arrives is joined by role.
    for (const { lead } of fresh ? [] : sides) {
      const inMain = (await listThreadsOfParticipant(lead.id)).some((t) => t.id === mainId);
      if (!inMain) await joinThreads(client, lead, [main]);
    }
  } catch (error) {
    logger.warn({ message: `Could not provide the town thread of game ${game.id}.`, error });
  }
};
