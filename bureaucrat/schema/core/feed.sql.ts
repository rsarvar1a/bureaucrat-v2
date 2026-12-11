import { bigint, index, jsonb, text, unique, uuid } from 'drizzle-orm/pg-core';
import { fk, primary, snowflake, timestamps } from '../helpers';
import { automaticTimestamp } from '../helpers/timestamps';
import { core } from './.schema.sql';
import { Game } from './games.sql';

/**
 * What a bot seat reads (ADR-008): one row per thing said or changed in a game that has a bot in it, in the
 * order it happened. `seq` only rises. Who may read a row is decided when the feed is read: `audience` names
 * the participants it is for alone; without one, `channel` is where it was said (anyone who reads that channel
 * reads the row), and with neither it is the whole game's.
 */
export const FeedEvent = core.table(
  'FeedEvent',
  {
    seq: bigint({ mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    kind: text().notNull(),
    /** `player` for words somebody typed, `game` for what the bot itself asserts. */
    origin: text().$type<'player' | 'game'>().notNull(),
    channel: snowflake(),
    audience: uuid().array(),
    /** The Discord message a text event is about, so an edit or a deletion can find what was recorded. */
    message: snowflake(),
    payload: jsonb().$type<Record<string, unknown>>().notNull(),
    createdAt: automaticTimestamp(),
  },
  (table) => [index().on(table.game, table.seq), index().on(table.game, table.message)],
);

/**
 * The last state of a game the feed told its bots about, a row per thing watched (`feed/marks.ts`). A change
 * is found by comparing these with the record, so nothing that changes a game has to know the feed exists.
 */
export const FeedMark = core.table(
  'FeedMark',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    key: text().notNull(),
    /** Null is a value like any other: no phase yet, never published. */
    value: jsonb().$type<unknown>(),
    ...timestamps(),
  },
  (table) => [unique().on(table.game, table.key)],
);
