import { lastFeedSeq, listFeedEvents, listProxiedByMessages } from '../../../../drizzle/feed';
import { listBorrowedEmojis } from '../../../../drizzle/proxies';
import { borrowedSource, customEmojiIn } from './emoji-rules';
import { listParticipants } from '../../../../drizzle/participants';
import { listSeating } from '../../../../drizzle/seating';
import { ROLE_LABEL, trackedRoles, type LogicalRole } from '../roles';
import { present, type Cast, type Shown } from './present';
import { channelsOf, readersOf, type Reader } from './reader';
import type { Said } from './text';
import { tidy } from './tidy';

/** The message a relayed reply quotes, read before there is a cast to resolve its mentions with. */
const quotedIn = (content: string): string | null => tidy({ members: new Map(), roles: new Map() }, content).quoted;

/** Who is who in the game, for naming the author of each message on a page. */
const castOf = async (reader: Reader, messages: bigint[], copies: string[]): Promise<Cast> => {
  const [participants, seating, proxied, tracked, borrowed] = await Promise.all([
    listParticipants(reader.game.id),
    listSeating(reader.game.id),
    listProxiedByMessages(messages),
    trackedRoles(reader.game.id),
    listBorrowedEmojis(copies.map(BigInt)),
  ]);
  const seatOf = new Map(
    seating.flatMap((row) => [row.seat.player, ...row.heads.map((head) => head.id)].map((id) => [id, row.seat])),
  );
  return {
    seat: reader.standing.seat?.id ?? null,
    members: new Map(
      participants.map((p) => {
        const seat = seatOf.get(p.id);
        return [String(p.member), { role: p.role, seat: seat?.id ?? null, number: seat?.seat ?? null }];
      }),
    ),
    roles: new Map(
      Object.entries(tracked).map(([role, id]) => [String(id), ROLE_LABEL[role as LogicalRole].toLowerCase()]),
    ),
    seats: new Map(seating.map((row) => [row.seat.id, { number: row.seat.seat, nickname: row.seat.nickname }])),
    proxied: new Map(proxied.map((row) => [String(row.message), row.seat])),
    numbers: new Map(seating.flatMap((row) => (row.member === null ? [] : [[row.seat.seat, row.seat.id]]))),
    pings: new Map(proxied.flatMap((row) => (row.pings ? [[String(row.message), row.pings]] : []))),
    emoji: new Map(borrowed.flatMap((row) => (row.name === null ? [] : [[String(row.source), row.name]]))),
  };
};

/**
 * A page of the reader's feed after a cursor. `next` is where to read from
 * after it: the last row shown, or the cursor unchanged when there was none.
 */
export const readFeed = async (
  reader: Reader,
  after: bigint,
  limit: number,
): Promise<{ events: Shown[]; next: string }> => {
  const channels = (await channelsOf(reader)).map((channel) => channel.id);
  const rows = await listFeedEvents(reader.game.id, after, limit, channels, readersOf(reader));
  if (rows.length === 0) return { events: [], next: String(after) };

  const messages = rows.flatMap((row) => {
    const said = row.kind === 'message.created' ? (row.payload as Said) : null;
    const replied = said ? (said.replyTo ?? quotedIn(said.content)) : null;
    return [...(row.message === null ? [] : [row.message]), ...(replied === null ? [] : [BigInt(replied)])];
  });
  const copies = rows.flatMap((row) => {
    const content = (row.payload as { content?: unknown }).content;
    return typeof content === 'string'
      ? customEmojiIn(content).flatMap((emoji) => borrowedSource(emoji.name) ?? [])
      : [];
  });
  const cast = await castOf(reader, [...new Set(messages)], [...new Set(copies)]);
  return { events: present(cast, rows), next: String(rows.at(-1)!.seq) };
};

/** Where the game's feed stands now, for a snapshot to say what it is true at. */
export const feedHead = (reader: Reader): Promise<bigint> => lastFeedSeq(reader.game.id);
