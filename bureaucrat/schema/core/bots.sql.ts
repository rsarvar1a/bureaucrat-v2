import { bigint, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { primary, snowflake, snowflakes, timestamps } from '../helpers';
import { core } from './.schema.sql';

/**
 * A program that plays seats through the bot interface (ADR-008), registered in one server. It has no Discord
 * account: `member` is what its Participant rows carry instead, from the range `isVirtual` recognises.
 */
export const Bot = core.table(
  'Bot',
  {
    id: primary.uuid(),
    ...snowflakes('guild'),
    member: bigint({ mode: 'bigint' }).notNull().generatedAlwaysAsIdentity({ startWith: 1, maxValue: 4194303 }),
    name: text().notNull(),
    avatar: text(),
    /** SHA-256 of the token, which is shown once and never kept; null when none is valid. */
    tokenHash: text(),
    createdBy: snowflake().notNull(),
    /** A retired bot keeps its name in the games it played and is offered to no new one. */
    retiredAt: timestamp(),
    ...timestamps(),
  },
  (table) => [unique().on(table.member), unique().on(table.tokenHash), unique().on(table.guild, table.name)],
);
