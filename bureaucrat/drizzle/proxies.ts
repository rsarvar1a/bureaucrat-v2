import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { db } from '../utilities/db';
import { BoothEcho, Mouthpiece, ProxiedMessage } from '../schema/core/proxies.sql';

export type ProxiedRow = typeof ProxiedMessage.$inferSelect;
export type MouthpieceRow = typeof Mouthpiece.$inferSelect;

/** Undefined when `source` has a row already: that message is being, or has been, said. */
export const insertProxied = async (row: typeof ProxiedMessage.$inferInsert): Promise<ProxiedRow | undefined> => {
  const [inserted] = await db.insert(ProxiedMessage).values(row).onConflictDoNothing().returning();
  return inserted;
};

export const setProxiedMessage = async (id: string, message: bigint) => {
  await db.update(ProxiedMessage).set({ message }).where(eq(ProxiedMessage.id, id));
};

export const deleteProxied = async (id: string) => {
  await db.delete(ProxiedMessage).where(eq(ProxiedMessage.id, id));
};

export const getProxiedBySource = async (source: bigint) => {
  const [row] = await db.select().from(ProxiedMessage).where(eq(ProxiedMessage.source, source));
  return row;
};

export const getProxiedByMessage = async (message: bigint) => {
  const [row] = await db.select().from(ProxiedMessage).where(eq(ProxiedMessage.message, message));
  return row;
};

/** The last thing a seat said in a channel or thread, for a head to correct or take back. */
export const getLastProxiedOfSeat = async (seatId: string, channel: bigint) => {
  const [row] = await db
    .select()
    .from(ProxiedMessage)
    .where(and(eq(ProxiedMessage.seat, seatId), eq(ProxiedMessage.channel, channel), isNotNull(ProxiedMessage.message)))
    .orderBy(desc(ProxiedMessage.createdAt))
    .limit(1);
  return row;
};

/** Rows whose send was never recorded: a restart finishes or drops them. */
export const listUnsentProxied = async (gameId: string) =>
  db
    .select()
    .from(ProxiedMessage)
    .where(and(eq(ProxiedMessage.game, gameId), isNull(ProxiedMessage.message)));

/** One prompt per seat and destination: asking again moves the row to the new prompt. */
export const upsertMouthpiece = async (row: typeof Mouthpiece.$inferInsert): Promise<MouthpieceRow> => {
  const [written] = await db
    .insert(Mouthpiece)
    .values(row)
    .onConflictDoUpdate({
      target: [Mouthpiece.seat, Mouthpiece.destination],
      set: { prompt: row.prompt, replyTo: row.replyTo ?? null },
    })
    .returning();
  return written!;
};

/** A seat listens on one message for one destination: whatever it had is replaced. */
export const replaceMouthpiece = async (row: typeof Mouthpiece.$inferInsert): Promise<MouthpieceRow> =>
  db.transaction(async (tx) => {
    await tx.delete(Mouthpiece).where(eq(Mouthpiece.seat, row.seat));
    const [written] = await tx.insert(Mouthpiece).values(row).returning();
    return written!;
  });

export const clearMouthpieceReply = async (id: string) => {
  await db.update(Mouthpiece).set({ replyTo: null }).where(eq(Mouthpiece.id, id));
};

export const getMouthpieceByPrompt = async (prompt: bigint) => {
  const [row] = await db.select().from(Mouthpiece).where(eq(Mouthpiece.prompt, prompt));
  return row;
};

export const getMouthpiece = async (seatId: string, destination: bigint) => {
  const [row] = await db
    .select()
    .from(Mouthpiece)
    .where(and(eq(Mouthpiece.seat, seatId), eq(Mouthpiece.destination, destination)));
  return row;
};

export const listMouthpiecesOfSeat = async (seatId: string) =>
  db.select().from(Mouthpiece).where(eq(Mouthpiece.seat, seatId));

export const listMouthpieces = async (gameId: string) =>
  db.select().from(Mouthpiece).where(eq(Mouthpiece.game, gameId));

export const deleteMouthpieceByPrompt = async (prompt: bigint) => {
  await db.delete(Mouthpiece).where(eq(Mouthpiece.prompt, prompt));
};

export const insertBoothEchoes = async (rows: (typeof BoothEcho.$inferInsert)[]) => {
  if (rows.length > 0) await db.insert(BoothEcho).values(rows).onConflictDoNothing();
};

export const getBoothEcho = async (message: bigint) => {
  const [row] = await db.select().from(BoothEcho).where(eq(BoothEcho.message, message));
  return row;
};

/** A booth's copy of a whisper-thread message; the last of them when it took several. */
export const getBoothEchoOf = async (origin: bigint, channel: bigint) => {
  const [row] = await db
    .select()
    .from(BoothEcho)
    .where(and(eq(BoothEcho.origin, origin), eq(BoothEcho.channel, channel)))
    .orderBy(desc(BoothEcho.message))
    .limit(1);
  return row;
};
