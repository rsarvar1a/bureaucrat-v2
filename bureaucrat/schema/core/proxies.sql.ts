import { boolean, index, integer, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { fk, primary, snowflake, timestamps } from '../helpers';
import { core } from './.schema.sql';
import { ProxyVia } from './enums.sql';
import { Game } from './games.sql';
import { Seating } from './seating.sql';

/**
 * Something the bot said as a hydra. The row is written before the send and
 * `message` filled after it, and only then is an in-place `source` deleted, so
 * a restart can tell what was left half done. `author` is the head who wrote
 * it, which the Storytellers may ask and the message stats count.
 */
export const ProxiedMessage = core.table(
  'ProxiedMessage',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    seat: fk(Seating.id, { nullable: true, onDelete: 'set null' }),
    author: snowflake().notNull(),
    via: ProxyVia().notNull(),
    /** The head's own message, where there was one, and the channel or thread it was written in. */
    source: snowflake(),
    sourceChannel: snowflake(),
    /** Where it was said, and the message that says it. */
    channel: snowflake().notNull(),
    message: snowflake(),
    /** A bot's own key for the request (`via` `api`), so one sent twice is said once. */
    key: text(),
    /** The seats its `!n` pings named, by number: the words as said no longer tell (a bot's seat is only named). */
    pings: integer().array(),
    ...timestamps(),
  },
  (table) => [unique().on(table.source), unique().on(table.message), unique().on(table.author, table.key)],
);

/**
 * A prompt in a hydra's own thread that the bot is listening to: a head's
 * reply to it is said as the hydra in `destination`. One per destination.
 */
export const Mouthpiece = core.table(
  'Mouthpiece',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    seat: fk(Seating.id, { onDelete: 'cascade' }),
    prompt: snowflake().notNull().unique(),
    destination: snowflake().notNull(),
    /** A message in `destination` that the next reply to the prompt answers; spent by that reply. */
    replyTo: snowflake(),
    ...timestamps(),
  },
  (table) => [unique().on(table.seat, table.destination)],
);

/**
 * A copy the bot made in a booth of something said in the whisper thread
 * (`origin`). It is how a reply made on one side of a whisper finds the
 * message it answers on every other side.
 */
export const BoothEcho = core.table(
  'BoothEcho',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    origin: snowflake().notNull(),
    channel: snowflake().notNull(),
    message: snowflake().notNull().unique(),
    ...timestamps(),
  },
  (table) => [index().on(table.origin, table.channel)],
);

/**
 * A reaction the bot shows for somebody, where the game hides its splits.
 * A head's own reaction would name them, so it is held for the hydra
 * (`seat`). In a whisper, whoever reacts in the thread itself (`member`) is
 * held too, since the hydras read it from their booths. `message` is the one
 * the town reads (in a whisper, the thread's).
 */
export const MaskedReaction = core.table(
  'MaskedReaction',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    seat: fk(Seating.id, { nullable: true, onDelete: 'cascade' }),
    member: snowflake(),
    channel: snowflake().notNull(),
    message: snowflake().notNull(),
    /** As Discord writes it: the character itself, or `<:name:id>`. */
    emoji: text().notNull(),
    ...timestamps(),
  },
  (table) => [
    unique().on(table.message, table.seat, table.emoji),
    unique().on(table.message, table.member, table.emoji),
  ],
);

/**
 * A custom emoji from a server the bot is not in, copied into the
 * application's own so the bot can react with it for a hydra. The copies are
 * capped across every server (`hydra/borrowed-emoji.ts`); past the cap the
 * one unused for longest goes, so what is evicted sits on the oldest messages.
 */
export const BorrowedEmoji = core.table('BorrowedEmoji', {
  id: primary.uuid(),
  source: snowflake().notNull().unique(),
  emoji: snowflake().notNull(),
  /** What the emoji is called where it comes from, which is the name a bot seat writes it by; null on an older copy. */
  name: text(),
  animated: boolean().notNull().default(false),
  uses: integer().notNull().default(1),
  usedAt: timestamp().notNull().defaultNow(),
  ...timestamps(),
});
