import type { FeedRow } from '../../../../drizzle/feed';
import type { Said } from './text';
import { tidy } from './tidy';

export type Author = {
  kind: 'seat' | 'storyteller' | 'kibitzer' | 'backpacker' | 'bureaucrat' | 'other';
  seat?: string;
  number?: number;
  name: string;
  /** The reader's own seat said it. */
  self: boolean;
};

/** What presenting a page of the feed to one reader needs to know of the game. */
export type Cast = {
  /** The reader's seat, if it has one. */
  seat: string | null;
  /** Everyone in the game by member id: their role, and the seat they hold or share. */
  members: Map<string, { role: string; seat: string | null; number: number | null }>;
  /** The game's Discord roles by id: `players`, `storytellers`. */
  roles: Map<string, string>;
  seats: Map<string, { number: number; nickname: string | null }>;
  /** The messages on the page, and the ones they reply to, that a seat said through the bot. */
  proxied: Map<string, string | null>;
  /** The held seats by number (`tidy`), and the seats each relayed message on the page pinged. */
  numbers?: Map<number, string>;
  pings?: Map<string, number[]>;
  /** The names of the copied emoji on the page (`tidy`). */
  emoji?: Map<string, string>;
};

export type Shown = {
  seq: string;
  at: string;
  kind: string;
  origin: 'player' | 'game';
  channel?: string;
  data: Record<string, unknown>;
};

const ROLE_KIND: Record<string, Author['kind']> = {
  Storyteller: 'storyteller',
  Kibitzer: 'kibitzer',
  Backpacker: 'backpacker',
};

const ofSeat = (cast: Cast, seat: string, name: string): Author => ({
  kind: 'seat',
  seat,
  ...(cast.seats.has(seat) ? { number: cast.seats.get(seat)!.number } : {}),
  name,
  self: seat === cast.seat,
});

/**
 * Who said a message, as the reader may know it. A seat's words through the
 * webhook are the seat's and nobody's in particular: the record of which head
 * typed them is never read here. A webhook message the record does not hold
 * (the earlier part of one too long for a single message) is matched to its
 * seat by the name it was said under.
 */
export const authorOf = (cast: Cast, message: string, said: Said): Author => {
  if (said.own) return { kind: 'bureaucrat', name: said.name, self: false };

  if (said.webhook) {
    const named = [...cast.seats].find(([, seat]) => seat.nickname !== null && seat.nickname === said.name)?.[0];
    const seat = cast.proxied.get(message) ?? named;
    return seat ? ofSeat(cast, seat, said.name) : { kind: 'other', name: said.name, self: false };
  }

  const member = said.author === null ? undefined : cast.members.get(said.author);
  if (member?.role === 'Player' && member.seat) return ofSeat(cast, member.seat, said.name);
  return { kind: (member && ROLE_KIND[member.role]) ?? 'other', name: said.name, self: false };
};

/** A message as read, with the seats a relayed `!n` named: there the words carry a name, not a mention. */
const read = (cast: Cast, message: string | null, content: string) => {
  const tidied = tidy({ ...cast, seats: cast.numbers }, content);
  const pinged = (message === null ? [] : (cast.pings?.get(message) ?? [])).flatMap(
    (number) => cast.numbers?.get(number) ?? [],
  );
  const seats = [...new Set([...tidied.mentions.seats, ...pinged])];
  return { ...tidied, mentions: { ...tidied.mentions, seats } };
};

const data = (cast: Cast, row: FeedRow): Record<string, unknown> => {
  const message = row.message === null ? null : String(row.message);
  switch (row.kind) {
    case 'message.created': {
      const said = row.payload as Said;
      const told = read(cast, message, said.content);
      if (said.own) {
        return {
          message,
          content: told.content,
          attachments: said.attachments,
          mentions: told.mentions,
          emoji: told.emoji,
        };
      }
      const replyTo = said.replyTo ?? told.quoted;
      const answered = replyTo === null ? undefined : cast.proxied.get(replyTo);
      return {
        message,
        author: authorOf(cast, message!, said),
        content: told.content,
        replyTo,
        attachments: said.attachments,
        mentions: told.mentions,
        emoji: told.emoji,
        addressed:
          cast.seat !== null &&
          (answered === cast.seat ||
            told.mentions.seats.includes(cast.seat) ||
            told.mentions.roles.includes('players')),
      };
    }
    case 'message.edited': {
      const { content, attachments } = row.payload as Pick<Said, 'content' | 'attachments'>;
      const told = read(cast, message, content);
      return { message, content: told.content, attachments, mentions: told.mentions, emoji: told.emoji };
    }
    case 'message.deleted':
      return { message, ...row.payload };
    default:
      return row.payload;
  }
};

/**
 * What Bureaucrat posts as itself (a card, a reminder, a ping for the people
 * at the table) is not somebody speaking, and is told as a notice so that
 * nothing reading messages has to pick it out. A seat's words through the
 * webhook are messages like any typed.
 */
const kindOf = (row: FeedRow): string => {
  if (row.origin !== 'game') return row.kind;
  if (row.kind === 'message.created') return 'notice.posted';
  if (row.kind === 'message.deleted') return 'notice.removed';
  return row.kind;
};

export const present = (cast: Cast, rows: FeedRow[]): Shown[] =>
  rows.map((row) => ({
    seq: String(row.seq),
    at: row.createdAt.toISOString(),
    kind: kindOf(row),
    origin: row.origin,
    ...(row.channel === null ? {} : { channel: String(row.channel) }),
    data: data(cast, row),
  }));
