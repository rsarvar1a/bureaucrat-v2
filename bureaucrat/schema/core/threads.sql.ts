import { foreignKey, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { fk, primary, snowflakes, timestamps } from '../helpers';
import { core } from './.schema.sql';
import { ThreadType } from './enums.sql';
import { Game } from './games.sql';
import { Participant } from './people.sql';

export const ManagedThread = core.table(
  'ManagedThread',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    kind: ThreadType().notNull(),
    tag: text(),
    /** A reveal's first publish; until then `/reveal read` and `/reveal react` let nobody in. */
    publishedAt: timestamp(),
    ...snowflakes('thread'),
    ...timestamps(),
  },
  (table) => [unique().on(table.game, table.id), unique().on(table.thread)],
);

export const ManagedThreadParticipant = core.table(
  'ManagedThreadParticipant',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    thread: fk(ManagedThread.id),
    participant: fk(Participant.id),
    ...timestamps(),
  },
  (table) => [
    unique().on(table.thread, table.participant),
    foreignKey({
      columns: [table.game, table.thread],
      foreignColumns: [ManagedThread.game, ManagedThread.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.game, table.participant],
      foreignColumns: [Participant.game, Participant.id],
    }).onDelete('cascade'),
  ],
);

/** A Backpacker (`follower`) reads what one Player (`target`) reads: `games/backpack.ts`. */
export const Follow = core.table(
  'Follow',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    target: fk(Participant.id),
    follower: fk(Participant.id),
    ...timestamps(),
  },
  (table) => [
    unique().on(table.target, table.follower),
    unique().on(table.follower),
    foreignKey({
      columns: [table.game, table.target],
      foreignColumns: [Participant.game, Participant.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.game, table.follower],
      foreignColumns: [Participant.game, Participant.id],
    }).onDelete('cascade'),
  ],
);
