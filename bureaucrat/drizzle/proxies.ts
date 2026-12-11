import { and, asc, count, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { db } from '../utilities/db';
import { BoothEcho, BorrowedEmoji, MaskedReaction, Mouthpiece, ProxiedMessage } from '../schema/core/proxies.sql';
import { Seating } from '../schema/core/seating.sql';

export type ProxiedRow = typeof ProxiedMessage.$inferSelect;
export type MouthpieceRow = typeof Mouthpiece.$inferSelect;

/** Undefined when `source`, or the author's `key`, has a row already: that message is being, or has been, said. */
export const insertProxied = async (row: typeof ProxiedMessage.$inferInsert): Promise<ProxiedRow | undefined> => {
  const [inserted] = await db.insert(ProxiedMessage).values(row).onConflictDoNothing().returning();
  return inserted;
};

export const setProxiedMessage = async (id: string, message: bigint, pings: number[] = []) => {
  await db
    .update(ProxiedMessage)
    .set({ message, pings: pings.length > 0 ? pings : null })
    .where(eq(ProxiedMessage.id, id));
};

export const deleteProxied = async (id: string) => {
  await db.delete(ProxiedMessage).where(eq(ProxiedMessage.id, id));
};

export const getProxiedBySource = async (source: bigint) => {
  const [row] = await db.select().from(ProxiedMessage).where(eq(ProxiedMessage.source, source));
  return row;
};

export const getProxiedByKey = async (author: bigint, key: string) => {
  const [row] = await db
    .select()
    .from(ProxiedMessage)
    .where(and(eq(ProxiedMessage.author, author), eq(ProxiedMessage.key, key)));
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

/** Whose reaction it is: a hydra's, by its seat, or a member's own. */
type Holder = { seat: string } | { member: bigint };
type Held = Pick<typeof MaskedReaction.$inferInsert, 'game' | 'channel' | 'message' | 'emoji'> & Holder;

const heldBy = (held: Pick<Held, 'message' | 'emoji'> & Holder) =>
  and(
    eq(MaskedReaction.message, held.message),
    'seat' in held ? eq(MaskedReaction.seat, held.seat) : eq(MaskedReaction.member, held.member),
    eq(MaskedReaction.emoji, held.emoji),
  );

export const setMaskedReaction = async (held: Held) => {
  await db.insert(MaskedReaction).values(held).onConflictDoNothing();
};

export const unsetMaskedReaction = async (held: Pick<Held, 'message' | 'emoji'> & Holder) => {
  await db.delete(MaskedReaction).where(heldBy(held));
};

/** Reacting again takes it back: a head's own reaction never stays to be removed by hand. */
export const toggleMaskedReaction = async (held: Held): Promise<void> => {
  const [inserted] = await db.insert(MaskedReaction).values(held).onConflictDoNothing().returning();
  if (!inserted) await unsetMaskedReaction(held);
};

/** What is held on a message, oldest first: a hydra's with its seat's name and lead, a member's with the member. */
export const listMaskedReactions = async (message: bigint) =>
  db
    .select({
      emoji: MaskedReaction.emoji,
      seat: Seating.id,
      nickname: Seating.nickname,
      lead: Seating.player,
      member: MaskedReaction.member,
    })
    .from(MaskedReaction)
    .leftJoin(Seating, eq(Seating.id, MaskedReaction.seat))
    .where(eq(MaskedReaction.message, message))
    .orderBy(MaskedReaction.createdAt);

export const getBorrowedEmoji = async (source: bigint) => {
  const [row] = await db.select().from(BorrowedEmoji).where(eq(BorrowedEmoji.source, source));
  return row;
};

/** The copy of an emoji, counted as used once more; undefined when there is none. */
export const useBorrowedEmoji = async (source: bigint) => {
  const [row] = await db
    .update(BorrowedEmoji)
    .set({ uses: sql`${BorrowedEmoji.uses} + 1`, usedAt: new Date() })
    .where(eq(BorrowedEmoji.source, source))
    .returning();
  return row;
};

/** Undefined when another reaction copied the same emoji first. */
export const insertBorrowedEmoji = async (row: typeof BorrowedEmoji.$inferInsert) => {
  const [inserted] = await db.insert(BorrowedEmoji).values(row).onConflictDoNothing().returning();
  return inserted;
};

/** The copies that know what they are called, lately used first: what a bot seat may write by name. */
export const listNamedBorrowedEmojis = () =>
  db.select().from(BorrowedEmoji).where(isNotNull(BorrowedEmoji.name)).orderBy(desc(BorrowedEmoji.usedAt));

export const listBorrowedEmojis = async (sources: bigint[]) =>
  sources.length === 0 ? [] : db.select().from(BorrowedEmoji).where(inArray(BorrowedEmoji.source, sources));

/** An older copy learns its name the next time the emoji is seen. */
export const nameBorrowedEmoji = async (source: bigint, name: string, animated: boolean) => {
  await db
    .update(BorrowedEmoji)
    .set({ name, animated })
    .where(and(eq(BorrowedEmoji.source, source), isNull(BorrowedEmoji.name)));
};

export const countBorrowedEmojis = async (): Promise<number> => {
  const [row] = await db.select({ n: count() }).from(BorrowedEmoji);
  return row?.n ?? 0;
};

/** The copy unused for longest; among equals, the one used least. */
export const stalestBorrowedEmoji = async () => {
  const [row] = await db
    .select()
    .from(BorrowedEmoji)
    .orderBy(asc(BorrowedEmoji.usedAt), asc(BorrowedEmoji.uses))
    .limit(1);
  return row;
};

export const deleteBorrowedEmoji = async (id: string) => {
  await db.delete(BorrowedEmoji).where(eq(BorrowedEmoji.id, id));
};
