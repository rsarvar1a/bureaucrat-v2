import { ChannelType, ThreadAutoArchiveDuration, type Client, type TextChannel } from 'discord.js';
import { writable } from '../../../../engine/discord/views/threads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { insertManagedThread, listManagedThreads } from '../../../../drizzle/managed-threads';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';
import { logger } from '../../../../utilities/logger';
import { hydrasOf } from '../hydra/names';
import { HYDRA } from '../hydra/rules';
import { joinThreads, type ManagedThreadRow, type ParticipantRow } from '../membership';
import { boothTag, boothThreadName, boothsOf } from './rules';

type GameRow = typeof Game.$inferSelect;

/**
 * Booths: how hydras whisper in a game that hides who is in them. A thread
 * shows its members, so a hydra cannot sit in a whisper thread with the
 * other side. Each hydra in the whisper has a thread of its own instead, its
 * booth, and the bot carries what is said between the booths and the whisper
 * thread (`hydra/listen.ts`), where the members who play alone and the
 * Storytellers are and where the whole exchange can be read.
 */

/** Which of a whisper's members must not be put in its thread: the hydras' leads, where splits are hidden. */
export const secludedOf = async (gameId: string, members: ParticipantRow[]): Promise<ParticipantRow[]> => {
  if ((await getOrCreateGameSettings(gameId)).hydraSplits !== 'hidden') return [];
  const hydras = await hydrasOf(gameId);
  return members.filter((member) => hydras.has(member.id));
};

export const listBooths = async (gameId: string, main: ManagedThreadRow): Promise<ManagedThreadRow[]> =>
  boothsOf(await listManagedThreads(gameId, 'booth'), main.id);

/** Where one member of a whisper reads and writes it: their hydra's booth when it has one, else the thread. */
export const sideFor = async (gameId: string, main: ManagedThreadRow, participantId: string): Promise<bigint> =>
  (await listBooths(gameId, main)).find((booth) => booth.tag === boothTag(main.id, participantId))?.thread ??
  main.thread;

/** Every secluded hydra has its booth for this whisper thread, open, with its heads in it. */
export const ensureBooths = async (
  client: Client,
  game: GameRow,
  main: ManagedThreadRow,
  secluded: ParticipantRow[],
  whisperName: string,
): Promise<void> => {
  if (secluded.length === 0) return;

  const [existing, hydras] = await Promise.all([listBooths(game.id, main), hydrasOf(game.id)]);
  const channel = (await client.channels.fetch(String(game.channel))) as TextChannel;

  for (const lead of secluded) {
    const tag = boothTag(main.id, lead.id);
    const called = hydras.get(lead.id)?.nickname ?? HYDRA;
    try {
      let row = existing.find((booth) => booth.tag === tag);
      if (row) {
        const thread = await client.channels.fetch(String(row.thread));
        if (thread?.isThread()) {
          await writable(thread);
          if (thread.locked) await thread.setLocked(false, 'Whisper reopened');
        }
      } else {
        const thread = await channel.threads.create({
          name: boothThreadName(called, whisperName),
          type: ChannelType.PrivateThread,
          invitable: false,
          autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
          reason: `Whisper in ${game.name}`,
        });
        row = await insertManagedThread({ game: game.id, kind: 'booth', tag, thread: BigInt(thread.id) });
        await thread.send({ content: S.proxies.boothNote(called), allowedMentions: { parse: [] } });
      }
      // The heads and their Backpackers come with the lead.
      await joinThreads(client, lead, [row]);
    } catch (error) {
      logger.warn({ message: `Could not provide the whisper booth of ${called} in game ${game.id}.`, error });
    }
  }
};
