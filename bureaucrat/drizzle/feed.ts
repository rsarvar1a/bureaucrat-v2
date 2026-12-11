import { and, arrayOverlaps, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { db } from '../utilities/db';
import { FeedEvent, FeedMark } from '../schema/core/feed.sql';
import { Game } from '../schema/core/games.sql';
import { Participant } from '../schema/core/people.sql';
import { ProxiedMessage } from '../schema/core/proxies.sql';
import { VIRTUAL_LIMIT } from '../utilities/virtual';

export type FeedRow = typeof FeedEvent.$inferSelect;
export type NewFeedEvent = Omit<typeof FeedEvent.$inferInsert, 'seq' | 'createdAt'>;

export const insertFeedEvents = async (rows: NewFeedEvent[]): Promise<FeedRow[]> =>
  rows.length === 0 ? [] : db.insert(FeedEvent).values(rows).returning();

/**
 * What follows a cursor for one reader: rows for the whole game, rows said in a channel the reader reads, and
 * rows addressed to any of `readers` (the bot's own participant and whom it acts as).
 */
export const listFeedEvents = async (
  gameId: string,
  after: bigint,
  limit: number,
  channels: bigint[],
  readers: string[],
): Promise<FeedRow[]> =>
  db
    .select()
    .from(FeedEvent)
    .where(
      and(
        eq(FeedEvent.game, gameId),
        gt(FeedEvent.seq, after),
        or(
          and(
            isNull(FeedEvent.audience),
            channels.length > 0
              ? or(isNull(FeedEvent.channel), inArray(FeedEvent.channel, channels))
              : isNull(FeedEvent.channel),
          ),
          arrayOverlaps(FeedEvent.audience, readers),
        ),
      ),
    )
    .orderBy(asc(FeedEvent.seq))
    .limit(limit);

/** The newest row of a game, whoever it is for: where a reader who has seen everything stands. */
export const lastFeedSeq = async (gameId: string): Promise<bigint> => {
  const [row] = await db
    .select({ seq: FeedEvent.seq })
    .from(FeedEvent)
    .where(eq(FeedEvent.game, gameId))
    .orderBy(desc(FeedEvent.seq))
    .limit(1);
  return row?.seq ?? 0n;
};

/** Whose a message in the feed is (`player` or `game`), by its first row; null when the feed does not hold it. */
export const feedOriginOf = async (gameId: string, message: bigint) => {
  const [row] = await db
    .select({ origin: FeedEvent.origin })
    .from(FeedEvent)
    .where(and(eq(FeedEvent.game, gameId), eq(FeedEvent.message, message)))
    .orderBy(asc(FeedEvent.seq))
    .limit(1);
  return row?.origin ?? null;
};

export const feedHasMessage = async (gameId: string, message: bigint): Promise<boolean> => {
  const [row] = await db
    .select({ seq: FeedEvent.seq })
    .from(FeedEvent)
    .where(and(eq(FeedEvent.game, gameId), eq(FeedEvent.message, message)))
    .limit(1);
  return row !== undefined;
};

/** The bots in a game: participants whose member is no Discord user (`isVirtual`). */
export const listVirtualParticipants = async (gameId: string) =>
  db
    .select()
    .from(Participant)
    .where(and(eq(Participant.game, gameId), gt(Participant.member, 0n), lt(Participant.member, VIRTUAL_LIMIT)));

/** The games a member is in that are not over, with their row in each. */
export const listOpenGamesOfMember = async (member: bigint) =>
  db
    .select({ game: Game, participant: Participant })
    .from(Participant)
    .innerJoin(Game, eq(Participant.game, Game.id))
    .where(and(eq(Participant.member, member), ne(Game.state, 'completed')))
    .orderBy(asc(Game.createdAt));

/** Which of these messages a seat said through the bot, and which seat. */
export const listProxiedByMessages = async (messages: bigint[]) =>
  messages.length === 0
    ? []
    : db
        .select({ message: ProxiedMessage.message, seat: ProxiedMessage.seat, pings: ProxiedMessage.pings })
        .from(ProxiedMessage)
        .where(and(isNotNull(ProxiedMessage.message), inArray(ProxiedMessage.message, messages)));

export const listFeedMarks = async (gameId: string) => db.select().from(FeedMark).where(eq(FeedMark.game, gameId));

export const upsertFeedMark = async (gameId: string, key: string, value: unknown) => {
  await db
    .insert(FeedMark)
    .values({ game: gameId, key, value })
    .onConflictDoUpdate({ target: [FeedMark.game, FeedMark.key], set: { value, updatedAt: new Date() } });
};

export const deleteFeedMark = async (gameId: string, key: string) => {
  await db.delete(FeedMark).where(and(eq(FeedMark.game, gameId), eq(FeedMark.key, key)));
};

/** Games that ended before `cutoff` lose their feed: the export is the lasting record of what was said. */
export const deleteFeedsEndedBefore = async (cutoff: Date): Promise<number> => {
  const ended = db
    .select({ id: Game.id })
    .from(Game)
    .where(and(eq(Game.state, 'completed'), lt(Game.endedAt, cutoff)));
  const gone = await db
    .delete(FeedEvent)
    .where(inArray(FeedEvent.game, ended))
    .returning({ seq: sql<number>`1` });
  await db.delete(FeedMark).where(inArray(FeedMark.game, ended));
  return gone.length;
};
