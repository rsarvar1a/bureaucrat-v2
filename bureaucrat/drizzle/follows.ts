import { asc, eq } from 'drizzle-orm';
import { db } from '../utilities/db';
import { Participant } from '../schema/core/people.sql';
import { Follow } from '../schema/core/threads.sql';

type InsertFollow = typeof Follow.$inferInsert;

export const insertFollow = async (row: InsertFollow) => {
  const [inserted] = await db.insert(Follow).values(row).onConflictDoNothing().returning();
  return inserted;
};

export const getFollowOf = async (followerId: string) => {
  const [row] = await db.select().from(Follow).where(eq(Follow.follower, followerId));
  return row;
};

export const deleteFollowOf = async (followerId: string) => {
  await db.delete(Follow).where(eq(Follow.follower, followerId));
};

/** The Backpackers of one Player, as Participant rows. */
export const listFollowersOf = async (targetId: string) =>
  db
    .select({ participant: Participant })
    .from(Follow)
    .innerJoin(Participant, eq(Follow.follower, Participant.id))
    .where(eq(Follow.target, targetId))
    .orderBy(asc(Follow.createdAt))
    .then((rows) => rows.map((r) => r.participant));

export const listFollows = async (gameId: string) =>
  db.select({ follower: Follow.follower, target: Follow.target }).from(Follow).where(eq(Follow.game, gameId));

export const repointFollows = async (fromTargetId: string, toTargetId: string) => {
  await db.update(Follow).set({ target: toTargetId }).where(eq(Follow.target, fromTargetId));
};
