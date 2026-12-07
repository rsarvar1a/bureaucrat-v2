import { ChannelType, ThreadAutoArchiveDuration, type Client, type TextChannel } from 'discord.js';
import { writable } from '../../../../engine/discord/views/threads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { insertManagedThread, listManagedThreads } from '../../../../drizzle/managed-threads';
import { listParticipants } from '../../../../drizzle/participants';
import { listSeating } from '../../../../drizzle/seating';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';
import { logger } from '../../../../utilities/logger';
import { joinThreads, leaveThreads, threadKindsForRole, type ManagedThreadRow } from '../membership';
import { displayNames } from '../../views/queue/members';
import { listBooths } from '../whispers/booths';
import { busyWhispering } from '../whispers/restrict';
import { boothTag, boothThreadName } from '../whispers/rules';
import { HYDRA, townThreads } from './rules';

type GameRow = typeof Game.$inferSelect;

/**
 * The town in threads: a game that hides its splits makes the game channel
 * awkward to talk in, since a head may not type there at all. With
 * `GameSettings.hydraTown` the town talks in a private thread instead, built
 * as a whisper between everyone is. Every seat, shared or not, has a booth
 * on the `town` thread where its members simply type, and the bot carries
 * speech, replies and reactions between them (`hydra/listen.ts`,
 * `hydra/reactions.ts`): a hydra is said under its name, someone who plays
 * alone under their own. The thread itself holds the Storytellers and the
 * Kibitzers and is where the whole of it is read. A seat's booth is locked
 * while the seat is in a synchronous whisper (`syncTownLock`), which is why
 * those who play alone have one too. The game channel is left to the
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
 * The town thread and every seat's booth on it, with everyone where they
 * belong: a seat's members in its booth, nobody seated in the thread (its
 * member list would name a hydra's heads). Safe to call again, and called
 * whenever the table or the setting changes. Discord lets a server gain only
 * so many threads at a time, so a big table's first call waits the limit out.
 */
export const ensureTown = async (client: Client, game: GameRow): Promise<void> => {
  if (game.state !== 'running') return;
  if (!townThreads(await getOrCreateGameSettings(game.id))) return;

  let main: ManagedThreadRow | undefined;
  let channel: TextChannel;
  const participants = await listParticipants(game.id);
  const open = (name: string) =>
    channel.threads.create({
      name,
      type: ChannelType.PrivateThread,
      invitable: false,
      autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
      reason: `Game: ${game.name}`,
    });

  try {
    channel = (await client.channels.fetch(String(game.channel))) as TextChannel;
    main = (await listManagedThreads(game.id, 'town'))[0];
    if (!main) {
      const thread = await open(TOWN_THREAD);
      main = await insertManagedThread({ game: game.id, kind: 'town', tag: null, thread: BigInt(thread.id) });
      await thread.send({ content: S.proxies.townNote, allowedMentions: { parse: [] } });
      // Whoever arrives later is joined by role (`joinByRole`).
      for (const watcher of participants.filter((p) => threadKindsForRole(p.role).includes('town'))) {
        await joinThreads(client, watcher, [main]);
      }
    } else {
      const thread = await client.channels.fetch(String(main.thread)).catch(() => null);
      if (thread?.isThread()) await writable(thread);
    }
  } catch (error) {
    logger.warn({ message: `Could not provide the town thread of game ${game.id}.`, error });
    return;
  }

  const town = main;
  const seating = await listSeating(game.id);
  const names = await displayNames(
    client,
    game.guild,
    seating.flatMap((row) => (row.member === null ? [] : [row.member])),
  );
  const booths = await listBooths(game.id, town);

  for (const row of seating) {
    const lead = participants.find((p) => p.id === row.seat.player);
    if (!lead) continue;
    try {
      // From before every seat had a side: someone who played alone sat in the thread itself.
      for (const id of [lead.id, ...row.heads.map((head) => head.id)]) {
        const member = participants.find((p) => p.id === id);
        const inMain = (await listThreadsOfParticipant(id)).some((t) => t.id === town.id);
        if (member && inMain) await leaveThreads(client, member, [town]);
      }

      const hydra = row.heads.length > 0;
      const called = hydra
        ? (row.seat.nickname ?? HYDRA)
        : (row.seat.nickname ?? names[String(lead.member)] ?? `seat-${row.seat.seat}`);
      const tag = boothTag(town.id, lead.id);
      let booth = booths.find((b) => b.tag === tag);
      const fresh = !booth;
      if (!booth) {
        const thread = await open(boothThreadName(called, TOWN_THREAD));
        booth = await insertManagedThread({ game: game.id, kind: 'booth', tag, thread: BigInt(thread.id) });
        await thread.send({
          content: hydra ? S.proxies.townBoothNote(called) : S.proxies.townSideNote,
          allowedMentions: { parse: [] },
        });
      }
      // The heads and the Backpackers come with the lead.
      await joinThreads(client, lead, [booth]);
      if (fresh) await syncTownLock(client, game, lead.id);
    } catch (error) {
      logger.warn({ message: `Could not provide the town booth of seat ${row.seat.seat} in game ${game.id}.`, error });
    }
  }
};
