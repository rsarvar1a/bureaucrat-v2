import { boolean, integer, jsonb, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { primary, snowflake, snowflakes, timestamps } from '../helpers';
import { core } from './.schema.sql';
import {
  Alignment,
  GameState,
  HydraAuthority,
  HydraRelay,
  HydraSplits,
  HydraVoice,
  Phase,
  PlayerState,
  PostCapMode,
  SignupMode,
  WhisperMode,
} from './enums.sql';
import { Queue } from './queues.sql';
import { fk } from '../helpers/foreign-key';

export const Game = core.table('Game', {
  id: primary.uuid(),
  queue: fk(Queue.id, { nullable: true, onDelete: 'set null' }),
  creator: snowflake().notNull(),
  name: text().notNull(),
  /** The queue entry's pitch, kept so a withdrawn game can go back into the queue as it came. */
  description: text(),
  state: GameState().notNull().default('signups'),
  endedAt: timestamp(),
  /** Set with `endedAt` when the game was withdrawn rather than played out: it has no result and counts in none. */
  withdrawnAt: timestamp(),
  /** The last `/recruit`, from which the cooldown runs. */
  recruitedAt: timestamp(),
  /** The webhook in the game channel that speaks for conjoined hydras, made on first use. */
  webhook: snowflake(),
  ...snowflakes('guild', 'channel'),
  ...timestamps(),
});

export const GamePhase = core.table(
  'GamePhase',
  {
    id: primary.uuid(),
    game: fk(Game.id, { onDelete: 'cascade' }),
    phase: Phase().notNull(),
    on: integer().notNull(),
    nominationsOpenedAt: timestamp(),
    nominationsClosedAt: timestamp(),
    ...timestamps(),
  },
  (table) => [unique().on(table.game, table.phase, table.on), unique().on(table.game, table.id)],
);

export const GameSettings = core.table('GameSettings', {
  id: primary.uuid(),
  game: fk(Game.id, { onDelete: 'cascade' }).unique(),
  plannedThreads: text().array().notNull().default([]),
  playerCount: integer(),
  /** How `/signups signup` treats each role. A Storyteller is never `open` (`games/signup-modes.ts`). */
  playerSignups: SignupMode().notNull().default('applications'),
  kibitzerSignups: SignupMode().notNull().default('applications'),
  storytellerSignups: SignupMode().notNull().default('applications'),
  backpackerSignups: SignupMode().notNull().default('closed'),
  /** Null means by the table: as many as the base counts give evil for the players seated. */
  whispersPerDay: integer(),
  whisperMode: WhisperMode().notNull().default('sync'),
  asyncWhispersPerDay: integer().notNull().default(0),
  groupWhispers: boolean().notNull().default(false),
  travelerWhispers: boolean().notNull().default(false),
  neighbourWhispers: boolean().notNull().default(false),
  preciseWhisperTracking: boolean().notNull().default(false),
  nominationThread: text().default('Nominations'),
  nominateStoryteller: boolean().notNull().default(false),
  nominationsAfter: integer(),
  scriptThread: text().default('Script & Seating'),
  seatingThread: text().default('Script & Seating'),
  whisperThread: text().default('Whispers'),
  exposeRoles: boolean().notNull().default(false),
  rolesLive: boolean().notNull().default(true),
  /** Whether the town is told which seats are bots where it is not told who holds a seat (hidden splits). */
  botsShown: boolean().notNull().default(true),
  publishedSeating: jsonb().$type<PublishedSeat[]>(),
  publishedAt: timestamp(),
  liveSeatMap: jsonb().$type<Record<string, string | null>>(),
  hydraVoice: HydraVoice().notNull().default('separable'),
  hydraRelay: HydraRelay().notNull().default('in-place'),
  hydraSplits: HydraSplits().notNull().default('known'),
  hydraAuthority: HydraAuthority().notNull().default('any'),
  /** With hidden splits: the town talks in a thread of its own, each hydra from its side of it (`hydra/town.ts`). */
  hydraTown: boolean().notNull().default(false),
  /** Post caps (`games/caps/`): how a seat's public messages in one phase are held to the caps below. */
  postCapMode: PostCapMode().notNull().default('off'),
  /** The most public messages a seat may send in one phase, a day or a night alike; null is no cap, counting only. */
  postCap: integer(),
  /** The preset last applied (`games/presets.ts`), as a label only: the columns it wrote are what is read. */
  preset: text(),
  ...timestamps(),
});

export type PublishedSeat = {
  id: string;
  player: string | null;
  member: string | null;
  /** The other heads of a hydra, as members; absent for a seat nobody shares. */
  heads?: string[];
  seat: number;
  nickname: string | null;
  state: (typeof PlayerState.enumValues)[number];
  traveler: boolean;
  trueRole: string | null;
  trueAlignment: (typeof Alignment.enumValues)[number] | null;
  apparentRole: string | null;
  apparentAlignment: (typeof Alignment.enumValues)[number] | null;
};
