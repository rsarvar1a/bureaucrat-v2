import type { Client, TextBasedChannel } from 'discord.js';
import { listViews } from '../../../engine/discord/views/query';
import { listFollows } from '../../../drizzle/follows';
import { getOrCreateGameSettings } from '../../../drizzle/game-settings';
import { listParticipants } from '../../../drizzle/participants';
import { insertQueueEntryAt } from '../../../drizzle/queue-entries';
import { insertSignups } from '../../../drizzle/queue-entry-signups';
import { getQueue } from '../../../drizzle/queues';
import { returnScriptToEntry } from '../../../drizzle/scripts';
import { listSignups } from '../../../drizzle/signups';
import type { Game } from '../../../schema/core/games.sql';
import type { Queue, QueueEntry } from '../../../schema/core/queues.sql';
import { logger } from '../../../utilities/logger';
import { queueEvents } from '../views/queue/events';
import { ensureEntryThread } from '../views/queue/thread';
import { spawnByRoute } from './create';
import { endGame } from './end';
import { publish } from './publish';
import { entryModeFrom } from './signup-modes';

type GameRow = typeof Game.$inferSelect;
type QueueRow = typeof Queue.$inferSelect;
type EntryRow = typeof QueueEntry.$inferSelect;

/** What a withdrawn game goes back into its queue as: `claimEntry`, read backwards. */
type Roster = {
  member: bigint;
  role: 'Player' | 'Storyteller' | 'Kibitzer' | 'Backpacker';
  message?: string | null;
  /** Whom a Backpacker follows, or asked to. */
  follows?: bigint | null;
}[];

export type WithdrawResult = {
  game: GameRow;
  queue: QueueRow | null;
  /** The entry it went back in as, when it came from a queue and was asked to. */
  entry: EntryRow | null;
};

/** The entry's card, in the queue's entries thread under its panel, as Join Queue posts it. */
const postEntryCard = async (client: Client, queue: QueueRow, entry: EntryRow): Promise<void> => {
  const [panel] = await listViews({ route: 'queue', entityId: queue.id });
  if (!panel) return;

  const thread = await ensureEntryThread(client, String(panel.channel), String(panel.message), queue.name);
  await spawnByRoute(
    'qentry',
    { client, channel: thread as TextBasedChannel },
    { parent: panel.id, entityId: entry.id },
  );
};

const requeue = async (
  client: Client,
  game: GameRow,
  queue: QueueRow,
  members: Roster,
  pending: Roster,
): Promise<EntryRow> => {
  const settings = await getOrCreateGameSettings(game.id);
  const entry = await insertQueueEntryAt(
    {
      queue: queue.id,
      storyteller: game.creator,
      title: game.name,
      description: game.description ?? '',
      signups: entryModeFrom(settings),
    },
    queue.bounceback,
  );

  await returnScriptToEntry(game.id, entry.id);

  const others = (rows: Roster) => rows.filter((row) => row.member !== game.creator);
  await insertSignups([
    // A Backpacker goes back as a request: their Player is asked again when the entry is next a game.
    ...others(members).map((row) => ({
      entry: entry.id,
      member: row.member,
      role: row.role,
      accepted: row.role === 'Backpacker' ? null : true,
      follows: row.follows ?? null,
    })),
    ...others(pending).map((row) => ({
      entry: entry.id,
      member: row.member,
      role: row.role,
      message: row.message ?? undefined,
      accepted: null,
      follows: row.follows ?? null,
    })),
  ]);

  try {
    await postEntryCard(client, queue, entry);
  } catch (error) {
    logger.warn({ message: `Could not post the card of entry ${entry.id}, bounced back from game ${game.id}.`, error });
  }
  await publish(client, [queueEvents(queue.id).EntriesChanged]);

  return entry;
};

/**
 * Forfeits a game: it ends with no result (`Game.withdrawnAt`), so nothing
 * counts it, and unless told otherwise it goes back into the queue it was
 * claimed from at the queue's bounceback position, with its script, its
 * members as accepted signups and its applicants still waiting.
 *
 * The vacancy is the caller's to offer, as with `endGame`; passing the new
 * entry as already passed keeps the slot from being offered straight back.
 */
export const withdrawGame = async (
  client: Client,
  game: GameRow,
  options: { requeue: boolean },
): Promise<WithdrawResult> => {
  const queue = game.queue ? ((await getQueue(game.queue)) ?? null) : null;

  // Read before the end: the roster is what the entry is rebuilt from.
  const [participants, pending, follows] = await Promise.all([
    listParticipants(game.id),
    listSignups(game.id),
    listFollows(game.id),
  ]);
  const hostOf = (id: string) => {
    const target = follows.find((f) => f.follower === id)?.target;
    return participants.find((p) => p.id === target)?.member ?? null;
  };
  const members: Roster = participants.map((p) => ({ member: p.member, role: p.role, follows: hostOf(p.id) }));

  const ended = await endGame(client, game, [], { withdrawn: true });
  const entry = queue && options.requeue ? await requeue(client, game, queue, members, pending) : null;

  return { game: ended, queue, entry };
};
