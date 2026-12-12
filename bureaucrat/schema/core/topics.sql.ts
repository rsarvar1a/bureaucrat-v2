import { boolean, integer, text, timestamp, unique, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { fk, primary, snowflake, snowflakes, timestamps } from '../helpers';
import { core } from './.schema.sql';
import { AnnotationVia, CitationHow } from './enums.sql';
import { Game } from './games.sql';

/**
 * A thread of commentary on an ended game, opened with `/topic new` in the
 * game's archived channel or in a copy of it off-server. `channel` is that
 * channel, in `guild`; the thread hangs under it. The scope (`kind`, `span`,
 * `covers`) is what the people who opened it say it is about, and stays
 * null where they have not said: whoever reads the record may fill it in.
 */
export const Topic = core.table(
  'Topic',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    ...snowflakes('guild', 'channel', 'thread'),
    brief: text().notNull(),
    kind: text(),
    span: text(),
    covers: text().array().notNull().default([]),
    openedBy: snowflake().notNull(),
    ...timestamps(),
  },
  (table) => [unique().on(table.thread)],
);

/**
 * One piece of commentary in a topic. Talk in the thread is not one: only a
 * message that begins by asking the bot to annotate, or a message of the game
 * added from its menu. `message` is that message, or the bot's line saying
 * what was added. `partOf` joins a reply to the annotation it continues, so
 * a thought in several parts reads as one. A deleted one keeps its row.
 */
export const Annotation = core.table(
  'Annotation',
  {
    id: primary.uuid(),
    topic: fk(Topic.id, { onDelete: 'cascade' }),
    game: fk(Game.id, { onDelete: 'cascade' }),
    author: snowflake().notNull(),
    authorName: text().notNull(),
    content: text().notNull().default(''),
    message: snowflake(),
    partOf: uuid().references((): AnyPgColumn => Annotation.id, { onDelete: 'set null' }),
    via: AnnotationVia().notNull(),
    deletedAt: timestamp(),
    ...timestamps(),
  },
  (table) => [unique().on(table.message)],
);

/**
 * A message of the game an annotation points at. `cited` and `channel` are
 * the message as it was pointed at, which in an off-server copy is the copy;
 * `original` is the message of the game it stands for, null where none was
 * found. `exact` is false where a long message was copied in pieces and the
 * piece pointed at is not the one on record.
 */
export const AnnotationCitation = core.table(
  'AnnotationCitation',
  {
    id: primary.uuid(),
    annotation: fk(Annotation.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    how: CitationHow().notNull(),
    cited: snowflake().notNull(),
    channel: snowflake(),
    original: snowflake(),
    exact: boolean().notNull().default(true),
  },
  (table) => [unique().on(table.annotation, table.position)],
);
