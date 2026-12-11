import { createWaiters } from '../../../../engine/api/waiters';
import { insertFeedEvents, listVirtualParticipants, type NewFeedEvent } from '../../../../drizzle/feed';
import { withLock } from '../../../../utilities/lock';

/** Readers holding a request open on a game's feed, woken when a row is written to it. */
export const feedWaiters = createWaiters();

const KNOWN_FOR = 30_000;
const known = new Map<string, { has: boolean; at: number }>();

/** What `reconcile` found, so the next message in the game does not ask again. */
export const noteBots = (gameId: string, has: boolean): void => {
  known.set(gameId, { has, at: Date.now() });
};

/**
 * Whether a game has a bot in it, which is whether it has a feed at all.
 * Asked for every message typed in a game, so the answer is kept a while; a
 * bot's arrival goes through `reconcile`, which corrects it at once.
 */
export const hasBots = async (gameId: string): Promise<boolean> => {
  const seen = known.get(gameId);
  if (seen && Date.now() - seen.at < KNOWN_FOR) return seen.has;
  const has = (await listVirtualParticipants(gameId)).length > 0;
  noteBots(gameId, has);
  return has;
};

/**
 * Writes to a game's feed, if it has one. One writer at a time per game: a
 * reader's cursor is the last `seq` it saw, so a lower one must never appear
 * after a higher one has been read.
 */
export const record = async (gameId: string, events: Omit<NewFeedEvent, 'game'>[]): Promise<void> => {
  if (events.length === 0 || !(await hasBots(gameId))) return;
  await withLock(`feed:${gameId}`, () => insertFeedEvents(events.map((event) => ({ ...event, game: gameId }))));
  feedWaiters.wake(gameId);
};
