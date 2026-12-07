import { and, asc, eq } from 'drizzle-orm';
import { db } from '../utilities/db';
import { Participant } from '../schema/core/people.sql';
import { SeatHead, Seating } from '../schema/core/seating.sql';

type ParticipantRow = typeof Participant.$inferSelect;
type SeatRow = typeof Seating.$inferSelect;

export const insertSeatHead = async (row: typeof SeatHead.$inferInsert) => {
  const [inserted] = await db.insert(SeatHead).values(row).onConflictDoNothing().returning();
  return inserted;
};

export const deleteSeatHead = async (participantId: string) => {
  await db.delete(SeatHead).where(eq(SeatHead.participant, participantId));
};

export const getSeatHead = async (participantId: string) => {
  const [row] = await db.select().from(SeatHead).where(eq(SeatHead.participant, participantId));
  return row;
};

export const repointSeatHead = async (fromParticipantId: string, toParticipantId: string) => {
  await db.update(SeatHead).set({ participant: toParticipantId }).where(eq(SeatHead.participant, fromParticipantId));
};

/** A seat's heads besides its lead, longest there first. */
export const listHeadsOfSeat = async (seatId: string): Promise<ParticipantRow[]> =>
  db
    .select({ participant: Participant })
    .from(SeatHead)
    .innerJoin(Participant, eq(SeatHead.participant, Participant.id))
    .where(eq(SeatHead.seat, seatId))
    .orderBy(asc(SeatHead.createdAt))
    .then((rows) => rows.map((r) => r.participant));

/** The heads of the seat a participant leads; none for anyone else. */
export const listHeadsLedBy = async (participantId: string): Promise<ParticipantRow[]> =>
  db
    .select({ participant: Participant })
    .from(Seating)
    .innerJoin(SeatHead, eq(SeatHead.seat, Seating.id))
    .innerJoin(Participant, eq(SeatHead.participant, Participant.id))
    .where(eq(Seating.player, participantId))
    .orderBy(asc(SeatHead.createdAt))
    .then((rows) => rows.map((r) => r.participant));

export const listSeatHeads = async (gameId: string) =>
  db
    .select({ seat: SeatHead.seat, id: Participant.id, member: Participant.member })
    .from(SeatHead)
    .innerJoin(Participant, eq(SeatHead.participant, Participant.id))
    .where(eq(SeatHead.game, gameId))
    .orderBy(asc(SeatHead.createdAt));

/**
 * Who a member is in a game and whom they act as: `principal` is the lead of
 * their seat when they are one of its other heads, and themselves otherwise.
 * Whispers, votes and nominations are all kept on the principal.
 */
export type Standing = {
  self: ParticipantRow;
  principal: ParticipantRow;
  seat: SeatRow | null;
  isHead: boolean;
  /** The seat is shared, whichever of its heads this is. */
  hydra: boolean;
};

export const standingOfParticipant = async (self: ParticipantRow): Promise<Standing> => {
  const head = await getSeatHead(self.id);
  const [seat] = head
    ? await db.select().from(Seating).where(eq(Seating.id, head.seat))
    : await db.select().from(Seating).where(eq(Seating.player, self.id));
  if (!seat) return { self, principal: self, seat: null, isHead: false, hydra: false };

  if (head) {
    const [lead] = seat.player ? await db.select().from(Participant).where(eq(Participant.id, seat.player)) : [];
    return { self, principal: lead ?? self, seat, isHead: true, hydra: true };
  }

  const [shared] = await db.select({ id: SeatHead.id }).from(SeatHead).where(eq(SeatHead.seat, seat.id)).limit(1);
  return { self, principal: self, seat, isHead: false, hydra: shared !== undefined };
};

export const standingOf = async (gameId: string, member: bigint): Promise<Standing | undefined> => {
  const [self] = await db
    .select()
    .from(Participant)
    .where(and(eq(Participant.game, gameId), eq(Participant.member, member)));
  return self ? standingOfParticipant(self) : undefined;
};

/**
 * Another head becomes the lead by the two rows trading members, not by the
 * seat being repointed: everything the seat has done (whispers and what they
 * cost, thread memberships, thread tags, Backpackers) is recorded against the
 * lead's row, and stays there. The heads of a seat are in the same threads,
 * so nothing else has to move. Negated first because `(game, member)` is unique.
 */
export const swapLead = async (leadId: string, headId: string): Promise<void> => {
  await db.transaction(async (tx) => {
    const [lead] = await tx.select().from(Participant).where(eq(Participant.id, leadId));
    const [head] = await tx.select().from(Participant).where(eq(Participant.id, headId));
    if (!lead || !head || lead.game !== head.game) return;

    await tx.update(Participant).set({ member: -lead.member }).where(eq(Participant.id, lead.id));
    await tx.update(Participant).set({ member: lead.member }).where(eq(Participant.id, head.id));
    await tx.update(Participant).set({ member: head.member }).where(eq(Participant.id, lead.id));
  });
};

/** `getParticipantByMember` for somebody about to act: the row their seat's record is kept on. */
export const getPrincipalByMember = async (gameId: string, member: bigint): Promise<ParticipantRow | undefined> =>
  (await standingOf(gameId, member))?.principal;
