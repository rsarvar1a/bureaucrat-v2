import { and, asc, count, desc, eq, gt, isNotNull, isNull, or } from 'drizzle-orm';
import { db } from '../utilities/db';
import { ExportChannel, ExportMessage, GameExport } from '../schema/core/exports.sql';
import { Annotation, AnnotationCitation, Topic } from '../schema/core/topics.sql';

export type TopicRow = typeof Topic.$inferSelect;
export type AnnotationRow = typeof Annotation.$inferSelect;
type InsertTopic = typeof Topic.$inferInsert;
type InsertAnnotation = typeof Annotation.$inferInsert;
export type Citation = Omit<typeof AnnotationCitation.$inferInsert, 'id' | 'annotation' | 'position'>;

export const insertTopic = async (row: InsertTopic): Promise<TopicRow> => {
  const [topic] = await db.insert(Topic).values(row).returning();
  return topic!;
};

export const getTopic = async (id: string): Promise<TopicRow | undefined> => {
  const [row] = await db.select().from(Topic).where(eq(Topic.id, id));
  return row;
};

export const getTopicByThread = async (thread: bigint): Promise<TopicRow | undefined> => {
  const [row] = await db.select().from(Topic).where(eq(Topic.thread, thread));
  return row;
};

/** The topics opened on a game under one channel (its own, or one copy of it), the newest first. */
export const listTopicsAt = async (gameId: string, channel: bigint): Promise<TopicRow[]> =>
  db
    .select()
    .from(Topic)
    .where(and(eq(Topic.game, gameId), eq(Topic.channel, channel)))
    .orderBy(desc(Topic.createdAt));

/** Every topic thread of a game, wherever it hangs: threads that are about the game, not of it. */
export const listTopicThreads = async (gameId: string): Promise<bigint[]> =>
  (await db.select({ thread: Topic.thread }).from(Topic).where(eq(Topic.game, gameId))).map((row) => row.thread);

export const updateTopic = async (
  id: string,
  patch: Partial<Pick<InsertTopic, 'brief' | 'kind' | 'span' | 'covers'>>,
): Promise<void> => {
  await db.update(Topic).set(patch).where(eq(Topic.id, id));
};

const writeCitations = async (
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  annotation: string,
  citations: Citation[],
): Promise<void> => {
  await tx.delete(AnnotationCitation).where(eq(AnnotationCitation.annotation, annotation));
  if (citations.length === 0) return;
  await tx
    .insert(AnnotationCitation)
    .values(citations.map((citation, position) => ({ ...citation, annotation, position })));
};

export const insertAnnotation = async (row: InsertAnnotation, citations: Citation[]): Promise<AnnotationRow> =>
  db.transaction(async (tx) => {
    const [annotation] = await tx.insert(Annotation).values(row).returning();
    await writeCitations(tx, annotation!.id, citations);
    return annotation!;
  });

/** What an annotation says and points at, written again from its edited message; it is no longer deleted. */
export const reviseAnnotation = async (
  id: string,
  patch: Pick<InsertAnnotation, 'content' | 'partOf' | 'authorName'>,
  citations: Citation[],
): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx
      .update(Annotation)
      .set({ ...patch, deletedAt: null })
      .where(eq(Annotation.id, id));
    await writeCitations(tx, id, citations);
  });
};

export const getAnnotationByMessage = async (message: bigint): Promise<AnnotationRow | undefined> => {
  const [row] = await db.select().from(Annotation).where(eq(Annotation.message, message));
  return row;
};

export const setAnnotationMessage = async (id: string, message: bigint): Promise<void> => {
  await db.update(Annotation).set({ message }).where(eq(Annotation.id, id));
};

/** Marks the annotation a message carried as deleted. Returns it, if there was one still standing. */
export const deleteAnnotationByMessage = async (message: bigint): Promise<AnnotationRow | undefined> => {
  const [row] = await db
    .update(Annotation)
    .set({ deletedAt: new Date() })
    .where(and(eq(Annotation.message, message), isNull(Annotation.deletedAt)))
    .returning();
  return row;
};

export const countAnnotations = async (topicId: string): Promise<number> => {
  const [row] = await db
    .select({ n: count() })
    .from(Annotation)
    .where(and(eq(Annotation.topic, topicId), isNull(Annotation.deletedAt)));
  return row?.n ?? 0;
};

/** The off-server copy of a game that lives in this channel, if one does. */
export const getCopyAt = async (guild: bigint, channel: bigint) => {
  const [row] = await db
    .select()
    .from(GameExport)
    .where(and(eq(GameExport.guild, guild), eq(GameExport.channel, channel), isNotNull(GameExport.destination)))
    .limit(1);
  return row;
};

/** The message of the game that a message of its copy copies. */
export const originalOfCopy = async (exportId: string, copy: bigint): Promise<bigint | undefined> => {
  const [row] = await db
    .select({ message: ExportMessage.message })
    .from(ExportMessage)
    .where(and(eq(ExportMessage.export, exportId), eq(ExportMessage.copiedTo, copy)))
    .limit(1);
  return row?.message;
};

/**
 * The next recorded copy after `copy` in one channel or thread of a copy. A
 * long message is copied in pieces and only the last is recorded, so this is
 * the message an earlier piece belongs to.
 */
export const nextOriginalIn = async (
  exportId: string,
  copyChannel: bigint,
  mainChannel: bigint,
  copy: bigint,
): Promise<bigint | undefined> => {
  const [row] = await db
    .select({ message: ExportMessage.message })
    .from(ExportMessage)
    .innerJoin(
      ExportChannel,
      and(eq(ExportChannel.export, ExportMessage.export), eq(ExportChannel.channel, ExportMessage.channel)),
    )
    .where(
      and(
        eq(ExportMessage.export, exportId),
        gt(ExportMessage.copiedTo, copy),
        copyChannel === mainChannel
          ? eq(ExportChannel.kind, 'channel')
          : or(eq(ExportChannel.copiedTo, copyChannel), eq(ExportChannel.channel, copyChannel)),
      ),
    )
    .orderBy(asc(ExportMessage.copiedTo))
    .limit(1);
  return row?.message;
};

/** Whether the record of a game holds this message, in any of its exports. */
export const recordHolds = async (gameId: string, message: bigint): Promise<boolean> => {
  const [row] = await db
    .select({ id: ExportMessage.id })
    .from(ExportMessage)
    .innerJoin(GameExport, eq(GameExport.id, ExportMessage.export))
    .where(and(eq(GameExport.game, gameId), eq(ExportMessage.message, message)))
    .limit(1);
  return row !== undefined;
};
