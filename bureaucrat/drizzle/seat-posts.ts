import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { db } from '../utilities/db';
import { SeatPosts } from '../schema/core/caps.sql';

export type SeatPostsRow = typeof SeatPosts.$inferSelect;

/**
 * Counts one more public message for a seat in a phase. With `limit`, the
 * count is taken only while it is still below it, in the one statement, so
 * two messages sent at once cannot both have the last place: undefined says
 * this one had none.
 */
export const countPost = async (
  key: { game: string; seat: string; phase: string },
  limit: number | null,
): Promise<SeatPostsRow | undefined> => {
  if (limit !== null && limit < 1) return undefined;
  const [row] = await db
    .insert(SeatPosts)
    .values({ ...key, count: 1 })
    .onConflictDoUpdate({
      target: [SeatPosts.seat, SeatPosts.phase],
      set: { count: sql`${SeatPosts.count} + 1`, updatedAt: new Date() },
      ...(limit === null ? {} : { setWhere: lt(SeatPosts.count, limit) }),
    })
    .returning();
  return row;
};

/** Gives a counted place back: what was to be said was not. */
export const uncountPost = async (seatId: string, phaseId: string) => {
  await db
    .update(SeatPosts)
    .set({ count: sql`${SeatPosts.count} - 1` })
    .where(and(eq(SeatPosts.seat, seatId), eq(SeatPosts.phase, phaseId), gt(SeatPosts.count, 0)));
};

export const getSeatPosts = async (seatId: string, phaseId: string) => {
  const [row] = await db
    .select()
    .from(SeatPosts)
    .where(and(eq(SeatPosts.seat, seatId), eq(SeatPosts.phase, phaseId)));
  return row;
};

/** Every seat's count in one phase; a seat that has said nothing has no row. */
export const listSeatPosts = async (phaseId: string) => db.select().from(SeatPosts).where(eq(SeatPosts.phase, phaseId));

/** Quiet for `more` messages from where the count stands now; the row as it then is. */
export const snoozeSeatPosts = async (seatId: string, phaseId: string, more: number) => {
  const [row] = await db
    .update(SeatPosts)
    // Summed wide and held to the column: a snooze of any size is a snooze, not an overflow.
    .set({ quietUntil: sql`least(${SeatPosts.count}::bigint + ${more}::bigint, 2147483647)::integer` })
    .where(and(eq(SeatPosts.seat, seatId), eq(SeatPosts.phase, phaseId)))
    .returning();
  return row;
};

/**
 * Puts a new notice in the row and hands back the one it replaced, read under
 * the row's lock so that of two notices posted at once exactly one is the
 * other's predecessor and neither is left behind.
 */
export const replaceNotice = async (seatId: string, phaseId: string, notice: bigint): Promise<bigint | null> =>
  db.transaction(async (tx) => {
    const [before] = await tx
      .select({ notice: SeatPosts.notice })
      .from(SeatPosts)
      .where(and(eq(SeatPosts.seat, seatId), eq(SeatPosts.phase, phaseId)))
      .for('update');
    await tx
      .update(SeatPosts)
      .set({ notice })
      .where(and(eq(SeatPosts.seat, seatId), eq(SeatPosts.phase, phaseId)));
    return before?.notice ?? null;
  });
