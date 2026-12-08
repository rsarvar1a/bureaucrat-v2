import { eq, and, asc, count, gt, gte, sql } from 'drizzle-orm';
import { db } from '../utilities/db';
import { Queue, QueueEntry } from '../schema/core/queues.sql';
import { View } from '../schema/abc/views.sql';

type InsertQueueEntry = {
  queue: string;
  storyteller: bigint;
  title: string;
  description: string;
  signups?: (typeof QueueEntry.$inferInsert)['signups'];
  preset?: string | null;
  minimumStartDate?: Date;
};

type UpdateQueueEntry = Partial<Omit<InsertQueueEntry, 'minimumStartDate'>> & {
  minimumStartDate?: Date | null;
};

export const insertQueueEntry = async (data: InsertQueueEntry) => {
  return db.transaction(async (tx) => {
    const [maxRow] = await tx
      .select({ max: sql<number>`coalesce(max(${QueueEntry.position}), 0)` })
      .from(QueueEntry)
      .where(eq(QueueEntry.queue, data.queue));

    const [row] = await tx
      .insert(QueueEntry)
      .values({ ...data, position: maxRow!.max + 1 })
      .returning();
    return row!;
  });
};

/**
 * An entry put in at `place`, counted from the front of the queue (1 is next
 * up), everything from there on moving back one. Past the end, or with no
 * place, it joins the back.
 */
export const insertQueueEntryAt = async (data: InsertQueueEntry, place: number | null) => {
  if (place === null) return insertQueueEntry(data);

  return db.transaction(async (tx) => {
    const entries = await tx
      .select({ position: QueueEntry.position })
      .from(QueueEntry)
      .where(eq(QueueEntry.queue, data.queue))
      .orderBy(asc(QueueEntry.position));

    const taken = entries[Math.max(1, place) - 1];
    const position = taken ? taken.position : (entries.at(-1)?.position ?? 0) + 1;

    if (taken) {
      await tx
        .update(QueueEntry)
        .set({ position: sql`${QueueEntry.position} + 1` })
        .where(and(eq(QueueEntry.queue, data.queue), gte(QueueEntry.position, position)));
    }

    const [row] = await tx
      .insert(QueueEntry)
      .values({ ...data, position })
      .returning();
    return row!;
  });
};

export const getQueueEntry = async (entryId: string) => {
  const [row] = await db.select().from(QueueEntry).where(eq(QueueEntry.id, entryId));
  return row;
};

export const listQueueEntries = async (queueId: string) => {
  return db.select().from(QueueEntry).where(eq(QueueEntry.queue, queueId)).orderBy(asc(QueueEntry.position));
};

/** Where each entry's card is, keyed by entry id: the link target on the queue card. */
export const listQueueEntryCards = async (queueId: string) => {
  const rows = await db
    .select({ entry: QueueEntry.id, channel: View.channel, message: View.message })
    .from(QueueEntry)
    .innerJoin(View, and(sql`${View.entityId} = ${QueueEntry.id}::text`, eq(View.route, 'qentry')))
    .where(eq(QueueEntry.queue, queueId));
  return new Map(rows.map((r) => [r.entry, { channel: r.channel, message: r.message }]));
};

export const updateQueueEntry = async (entryId: string, patch: UpdateQueueEntry) => {
  const [row] = await db.update(QueueEntry).set(patch).where(eq(QueueEntry.id, entryId)).returning();
  return row;
};

export const countEntriesByStoryteller = async (queueId: string, storyteller: bigint) => {
  const [row] = await db
    .select({ count: count() })
    .from(QueueEntry)
    .where(and(eq(QueueEntry.queue, queueId), eq(QueueEntry.storyteller, storyteller)));
  return row!.count;
};

export const deleteQueueEntry = async (entryId: string) => {
  const [row] = await db.delete(QueueEntry).where(eq(QueueEntry.id, entryId)).returning();
  return row;
};

export const bumpEntry = async (entryId: string) => {
  const entry = await getQueueEntry(entryId);
  if (!entry) return null;

  const [next] = await db
    .select()
    .from(QueueEntry)
    .where(and(eq(QueueEntry.queue, entry.queue), gt(QueueEntry.position, entry.position)))
    .orderBy(asc(QueueEntry.position))
    .limit(1);

  if (!next) return null;

  await db.update(QueueEntry).set({ position: next.position }).where(eq(QueueEntry.id, entry.id));
  await db.update(QueueEntry).set({ position: entry.position }).where(eq(QueueEntry.id, next.id));

  return { bumped: entry.id, swappedWith: next.id };
};

/**
 * The queue's entries in the order given, front first. An entry the list does
 * not name (one that joined while the pane was open) keeps its turn behind them.
 */
export const reorderQueueEntries = async (queueId: string, ordered: string[]) =>
  db.transaction(async (tx) => {
    const current = await tx
      .select({ id: QueueEntry.id })
      .from(QueueEntry)
      .where(eq(QueueEntry.queue, queueId))
      .orderBy(asc(QueueEntry.position));

    const held = new Set(current.map((row) => row.id));
    const named = ordered.filter((id) => held.has(id));
    const rest = current.map((row) => row.id).filter((id) => !named.includes(id));

    for (const [index, id] of [...named, ...rest].entries()) {
      await tx
        .update(QueueEntry)
        .set({ position: index + 1 })
        .where(eq(QueueEntry.id, id));
    }
  });

/** An entry taken to the back of another queue, signups and script with it. */
export const moveQueueEntry = async (entryId: string, queueId: string) =>
  db.transaction(async (tx) => {
    const [maxRow] = await tx
      .select({ max: sql<number>`coalesce(max(${QueueEntry.position}), 0)` })
      .from(QueueEntry)
      .where(eq(QueueEntry.queue, queueId));

    const [row] = await tx
      .update(QueueEntry)
      .set({ queue: queueId, position: maxRow!.max + 1 })
      .where(eq(QueueEntry.id, entryId))
      .returning();
    return row;
  });

export const listEntriesByStorytellerInGuild = async (storyteller: bigint, guildId: bigint) =>
  db
    .select({ entry: QueueEntry, queueName: Queue.name })
    .from(QueueEntry)
    .innerJoin(Queue, eq(QueueEntry.queue, Queue.id))
    .where(and(eq(QueueEntry.storyteller, storyteller), eq(Queue.guild, guildId)))
    .orderBy(asc(Queue.name), asc(QueueEntry.position));
