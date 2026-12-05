import { and, asc, eq, isNotNull, sql } from 'drizzle-orm';
import { db } from '../utilities/db';
import { Queue } from '../schema/core/queues.sql';
import { View } from '../schema/abc/views.sql';

type InsertQueue = typeof Queue.$inferInsert;

export const insertQueue = async (data: InsertQueue) => {
  const [row] = await db.insert(Queue).values(data).returning();
  return row!;
};

export const getQueue = async (queueId: string) => {
  const [row] = await db.select().from(Queue).where(eq(Queue.id, queueId));
  return row;
};

export const updateQueue = async (queueId: string, patch: Partial<InsertQueue>) => {
  const [row] = await db.update(Queue).set(patch).where(eq(Queue.id, queueId)).returning();
  return row;
};

export const deleteQueue = async (queueId: string) => {
  await db.delete(Queue).where(eq(Queue.id, queueId));
};

export const listQueuesByGuild = async (guildId: bigint) => {
  return db
    .select({
      id: Queue.id,
      name: Queue.name,
      description: Queue.description,
      mode: Queue.mode,
      channel: View.channel,
      message: View.message,
      view: View.id,
    })
    .from(Queue)
    .leftJoin(View, and(sql`${View.entityId} = ${Queue.id}::text`, eq(View.route, 'queue')))
    .where(eq(Queue.guild, guildId))
    .orderBy(asc(Queue.name));
};

/** The queues of a guild that file their games somewhere of their own. */
export const listQueueArchives = async (guildId: bigint) =>
  db
    .select({ id: Queue.id, archive: Queue.archive })
    .from(Queue)
    .where(and(eq(Queue.guild, guildId), isNotNull(Queue.archive)))
    .orderBy(asc(Queue.name));
