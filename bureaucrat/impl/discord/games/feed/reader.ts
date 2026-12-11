import type { Client } from 'discord.js';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getManagedThread, listManagedThreads } from '../../../../drizzle/managed-threads';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { standingOfParticipant, type Standing } from '../../../../drizzle/seat-heads';
import type { Bot } from '../../../../schema/core/bots.sql';
import type { Game, GameSettings } from '../../../../schema/core/games.sql';
import type { Participant } from '../../../../schema/core/people.sql';
import { townChannelOf } from '../hydra/town';
import { parseBoothTag } from '../whispers/rules';
import { kindOfThread, type ChannelKind } from './rules';

/** A bot looking at one game it is in: who it is there and whom it acts as. */
export type Reader = {
  bot: typeof Bot.$inferSelect;
  game: typeof Game.$inferSelect;
  settings: typeof GameSettings.$inferSelect;
  standing: Standing;
};

export const readerOf = async (
  bot: Reader['bot'],
  game: Reader['game'],
  self: typeof Participant.$inferSelect,
): Promise<Reader> => ({
  bot,
  game,
  settings: await getOrCreateGameSettings(game.id),
  standing: await standingOfParticipant(self),
});

/** The participants a row may be addressed to and reach this reader: itself, and the lead it acts as. */
export const readersOf = (reader: Reader): string[] => [
  ...new Set([reader.standing.self.id, reader.standing.principal.id]),
];

export type Readable = { id: bigint; kind: ChannelKind };

/**
 * Every place the reader's seat may read, which is what a person in it could
 * open in Discord: the game channel, the public threads, and the threads it
 * has a membership row for. A booth stands for the thread it is a side of,
 * which is read directly.
 */
export const channelsOf = async (reader: Reader): Promise<Readable[]> => {
  const { game, standing } = reader;
  const [town, open, mine] = await Promise.all([
    townChannelOf(game),
    listManagedThreads(game.id, 'public'),
    listThreadsOfParticipant(standing.self.id),
  ]);

  const found = new Map<bigint, ChannelKind>();
  found.set(game.channel, town === game.channel ? 'town' : 'public');
  for (const row of open) found.set(row.thread, 'public');
  for (const row of mine) {
    const main = row.kind === 'booth' ? parseBoothTag(row.tag)?.main : undefined;
    const thread = main ? await getManagedThread(main) : row;
    const kind = thread ? kindOfThread(thread.kind) : null;
    if (thread && kind) found.set(thread.thread, kind);
  }
  return [...found].map(([id, kind]) => ({ id, kind }));
};

/** A channel's name as Discord has it, when the bot has it to hand. */
export const channelName = (client: Client, id: bigint): string | null => {
  const channel = client.channels.cache.get(String(id));
  return channel && 'name' in channel ? channel.name : null;
};
