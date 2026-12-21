import { integer, unique } from 'drizzle-orm/pg-core';
import { fk, primary, snowflake, timestamps } from '../helpers';
import { core } from './.schema.sql';
import { Game, GamePhase } from './games.sql';
import { Seating } from './seating.sql';

/**
 * How many public messages a seat has sent in one phase (`games/caps/`). Kept
 * on the seat, not the member: a hydra's heads share one count, and whatever
 * the bot says for a seat is counted as the seat's. A phase the game steps
 * back over takes its counts with it.
 */
export const SeatPosts = core.table(
  'SeatPosts',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    seat: fk(Seating.id, { onDelete: 'cascade' }),
    phase: fk(GamePhase.id, { onDelete: 'cascade' }),
    count: integer().notNull().default(0),
    /** A soft cap's warnings are snoozed until the count reaches this. */
    quietUntil: integer().notNull().default(0),
    /** The last thing the seat was told about its cap, in its ST thread: the next one replaces it. */
    notice: snowflake(),
    ...timestamps(),
  },
  (table) => [unique().on(table.seat, table.phase)],
);
