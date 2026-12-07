import { and, asc, count, eq, isNull, sql, type SQL } from 'drizzle-orm';
import { db } from '../utilities/db';
import { SeatHead, Seating } from '../schema/core/seating.sql';
import { Participant } from '../schema/core/people.sql';

type InsertSeat = typeof Seating.$inferInsert;
type UpdateSeat = Partial<Omit<InsertSeat, 'id' | 'game'>>;

export type Head = { id: string; member: bigint };

/** `member` is null for an empty seat; `heads` are the others sharing a hydra's seat with it. */
export type SeatedPlayer = { seat: typeof Seating.$inferSelect; member: bigint | null; heads: Head[] };

export const headsBySeat = async (where: SQL | undefined): Promise<Map<string, Head[]>> => {
  const rows = await db
    .select({ seat: SeatHead.seat, id: Participant.id, member: Participant.member })
    .from(SeatHead)
    .innerJoin(Participant, eq(SeatHead.participant, Participant.id))
    .where(where)
    .orderBy(asc(SeatHead.createdAt));

  const map = new Map<string, Head[]>();
  for (const { seat, id, member } of rows) map.set(seat, [...(map.get(seat) ?? []), { id, member }]);
  return map;
};

export const listSeating = async (gameId: string): Promise<SeatedPlayer[]> => {
  const [rows, heads] = await Promise.all([
    db
      .select({ seat: Seating, member: Participant.member })
      .from(Seating)
      .leftJoin(Participant, eq(Seating.player, Participant.id))
      .where(eq(Seating.game, gameId))
      .orderBy(asc(Seating.seat)),
    headsBySeat(eq(SeatHead.game, gameId)),
  ]);
  return rows.map((row) => ({ ...row, heads: heads.get(row.seat.id) ?? [] }));
};

export const getSeatedPlayer = async (id: string): Promise<SeatedPlayer | undefined> => {
  const [row] = await db
    .select({ seat: Seating, member: Participant.member })
    .from(Seating)
    .leftJoin(Participant, eq(Seating.player, Participant.id))
    .where(eq(Seating.id, id));
  return row ? { ...row, heads: (await headsBySeat(eq(SeatHead.seat, id))).get(id) ?? [] } : undefined;
};

export const getSeat = async (id: string) => {
  const [row] = await db.select().from(Seating).where(eq(Seating.id, id));
  return row;
};

export const insertSeats = async (rows: InsertSeat[]) => {
  if (rows.length === 0) return [];
  return db.insert(Seating).values(rows).returning();
};

export const updateSeat = async (id: string, patch: UpdateSeat) => {
  const [row] = await db.update(Seating).set(patch).where(eq(Seating.id, id)).returning();
  return row;
};

export const deleteSeat = async (id: string) => {
  await db.delete(Seating).where(eq(Seating.id, id));
};

// Two passes inside one transaction: `unique(game, seat)` would refuse a
// direct renumbering the moment two rows met in the middle.
export const applySeatOrder = async (gameId: string, order: { id: string; seat: number }[]) => {
  await db.transaction(async (tx) => {
    await tx
      .update(Seating)
      .set({ seat: sql`-${Seating.seat}` })
      .where(eq(Seating.game, gameId));
    for (const { id, seat } of order) {
      await tx
        .update(Seating)
        .set({ seat })
        .where(and(eq(Seating.id, id), eq(Seating.game, gameId)));
    }
  });
};

export const listUnseatedPlayers = async (gameId: string) =>
  db
    .select({ participant: Participant })
    .from(Participant)
    .leftJoin(Seating, eq(Seating.player, Participant.id))
    .leftJoin(SeatHead, eq(SeatHead.participant, Participant.id))
    .where(and(eq(Participant.game, gameId), eq(Participant.role, 'Player'), isNull(Seating.id), isNull(SeatHead.id)))
    .orderBy(asc(Participant.createdAt))
    .then((rows) => rows.map((r) => r.participant));

export const countSeats = async (gameId: string) => {
  const [row] = await db.select({ n: count() }).from(Seating).where(eq(Seating.game, gameId));
  return row?.n ?? 0;
};

export const getSeatOfParticipant = async (participantId: string) => {
  const [row] = await db.select().from(Seating).where(eq(Seating.player, participantId));
  return row;
};
