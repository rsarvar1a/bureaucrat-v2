import { isPreset } from './presets';
import { clientOf, type SpawnTarget } from '../../../engine/discord/views/lifecycle';
import { countActiveGames, getGame } from '../../../drizzle/games';
import { updateGameSettings } from '../../../drizzle/game-settings';
import { listAcceptedSignups, listPendingSignups } from '../../../drizzle/queue-entry-signups';
import { adoptEntryScript } from '../../../drizzle/scripts';
import { insertSignups } from '../../../drizzle/signups';
import type { Queue, QueueEntry } from '../../../schema/core/queues.sql';
import { askHost } from './backpack';
import { createGame } from './create';
import { modesFromEntry, signupModePatch } from './signup-modes';
import { freeSlots } from './vacancy';
import { S } from '../../../strings';

type QueueRow = typeof Queue.$inferSelect;
type EntryRow = typeof QueueEntry.$inferSelect;

type Backpack<T> = T & { follows: bigint };

/** The entry's backpack signups worth carrying into the game: those whose Player is coming too. */
export const carriedBackpacks = <T extends { role: string; member: bigint; follows: bigint | null }>(
  signups: T[],
  coming: ReadonlySet<bigint>,
): Backpack<T>[] =>
  signups.filter((s): s is Backpack<T> => s.role === 'Backpacker' && s.follows !== null && coming.has(s.follows));

export type ClaimResult = Awaited<ReturnType<typeof createGame>>;

// The entry becomes the game: its storyteller and accepted signups carry over
// as participants, and the game points back at the queue so it counts against
// the queue's concurrency. The caller removes the entry afterwards.
export const claimEntry = async (target: SpawnTarget, queue: QueueRow, entry: EntryRow): Promise<ClaimResult> => {
  const signups = await listAcceptedSignups(entry.id);
  const of = (role: 'Storyteller' | 'Kibitzer' | 'Player') =>
    signups.filter((s) => s.role === role).map((s) => s.member);

  const created = await createGame(target, {
    guild: queue.guild,
    creator: entry.storyteller,
    name: entry.title,
    description: entry.description,
    queue: queue.id,
    category: queue.category,
    storytellers: of('Storyteller'),
    kibitzers: of('Kibitzer'),
    players: of('Player'),
    preset: isPreset(entry.preset) ? entry.preset : null,
  });

  // The entry's signup mode carries over, to each role of the game.
  await updateGameSettings(created.id, modesFromEntry(entry.signups));

  // The script the entry showed hopefuls is the game's from the start.
  await adoptEntryScript(entry.id, created.id);

  // Whoever was still waiting on the entry keeps waiting, now on the game.
  const pending = await listPendingSignups(entry.id);
  await insertSignups(
    pending
      .filter((s) => s.role !== 'Backpacker')
      .map((s) => ({ game: created.id, member: s.member, role: s.role, message: s.message ?? null })),
  );

  // A backpack lined up on the entry becomes a request on the game, whatever was said to it there: this is
  // where its Player can be asked. One whose Player did not come along is dropped.
  const coming = new Set([...of('Player'), ...pending.filter((s) => s.role === 'Player').map((s) => s.member)]);
  const backpacks = await insertSignups(
    carriedBackpacks([...signups, ...pending], coming).map((s) => ({
      game: created.id,
      member: s.member,
      role: 'Backpacker' as const,
      message: s.message ?? null,
      follows: s.follows,
    })),
  );
  const game = backpacks.length > 0 ? await getGame(created.id) : undefined;
  if (game) {
    await updateGameSettings(game.id, signupModePatch('Backpacker', 'applications'));
    for (const request of backpacks) await askHost(clientOf(target), game, request);
  }

  return created;
};

/** Whether a game may start from the queue now: `locked` is a Manager's hold, and outlasts a free slot. */
export const slotAvailable = async (
  queue: QueueRow,
): Promise<{ ok: true } | { ok: false; locked: boolean; reason: string }> => {
  if (queue.locked) return { ok: false, locked: true, reason: S.errors.queueLocked };

  const active = await countActiveGames(queue.id);
  return freeSlots(queue.concurrency, active) > 0
    ? { ok: true }
    : { ok: false, locked: false, reason: S.errors.noFreeSlot() };
};
