import { boolean, integer, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { primary, snowflake, snowflakes, timestamps } from '../helpers';
import { core } from './.schema.sql';
import { QueueMode, Role, SignupMode } from './enums.sql';
import { fk } from '../helpers/foreign-key';

export const Queue = core.table('Queue', {
  id: primary.uuid(),
  name: text().notNull(),
  description: text(),
  concurrency: integer(),
  entriesPerStoryteller: integer(),
  ...snowflakes('guild'),
  category: snowflake(),
  archive: snowflake(),
  entryPreviews: boolean().notNull().default(false),
  /** Needed on top of the server's Storyteller and Player roles, when any is set. */
  storytellerRoles: snowflake().array().notNull().default([]),
  playerRoles: snowflake().array().notNull().default([]),
  /** Recruitment for this queue's games, instead of the server's: no roles or a null cooldown follow the server. */
  recruitRoles: snowflake().array().notNull().default([]),
  recruitCooldown: integer(),
  /** Where a withdrawn game's entry rejoins the queue, counted from the front; null is the back. */
  bounceback: integer(),
  /** No game starts from a locked queue: claims are refused and slots are not offered. Entries still join. */
  locked: boolean().notNull().default(false),
  mode: QueueMode().notNull().default('threads'),
  ...timestamps(),
});

export const QueueEntry = core.table('QueueEntry', {
  id: primary.uuid(),
  queue: fk(Queue.id, { onDelete: 'cascade' }),
  storyteller: snowflake().notNull(),
  title: text().notNull(),
  description: text().notNull(),
  minimumStartDate: timestamp(),
  signups: SignupMode().notNull().default('applications'),
  /** The preset its game is to start from (`games/presets.ts`); null leaves the defaults. */
  preset: text(),
  position: integer().notNull().default(0),
  ...timestamps(),
});

export const QueueEntrySignup = core.table(
  'QueueEntrySignup',
  {
    id: primary.uuid(),
    ...snowflakes('member'),
    entry: fk(QueueEntry.id, { onDelete: 'cascade' }),
    role: Role().notNull(),
    message: text(),
    accepted: boolean(),
    /** Whom a Backpacker means to follow; asked once the entry is a game (`games/claim.ts`). */
    follows: snowflake(),
    ...timestamps(),
  },
  (table) => [unique().on(table.member, table.entry)],
);
