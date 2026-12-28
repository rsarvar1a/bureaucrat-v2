// The state the engine keeps. It follows docs/causal/theory.md: instances, fields, an active set.

import type { Cause as KillCause, FieldKind, Kind } from '../pack/ability';

export type Binding = 'printed' | 'bound' | 'semi' | 'unbound';
/**
 * no: real. lapsing: left by an empty gain. pending: stands in for a grant not yet made. believed:
 * what a believing ability has its holder think they are, which does not lapse (Y1, Y5).
 */
export type Phantom = 'no' | 'lapsing' | 'pending' | 'believed';
export type Until = { point: 'dusk' | 'day' | 'night'; count: number };
export type Clock = { phase: 'setup' | 'night' | 'day' | 'dusk'; n: number };

/**
 * Who holds an ability the Storyteller has (theory A14): no player, so never dead and never droisoned.
 * It is no seat, has no character and no side, and nothing that speaks of players speaks of it.
 */
export const STORYTELLER = 'storyteller';

export type Player = {
  id: string;
  name: string;
  character: string | null;
  alignment: string | null;
  alive: boolean;
  /** A dead player has used their one vote (V4). A revival gives it back. */
  voteSpent?: boolean;
};
export type Instance = {
  id: string;
  ability: string;
  holder: string;
  source: string | null;
  binding: Binding;
  worksWhenDead: boolean;
  ignoresOwnDroison: boolean;
  phantom: Phantom;
  /** Replaced or lapsed: it will never be instantiated again. */
  gone: boolean;
  spent: boolean;
  /** The once-only parts that have run (theory P1, L11), and the parts of its creation that have. */
  spentParts?: string[];
  met?: string[];
  born: number;
  /** The part of its source's ability that made it: a grant, a gain, a belief. */
  via?: string;
  /** When it was made, for what counts its days. */
  made?: Clock;
  /** Why it is gone, where that was something other than being replaced (A2, A3). */
  lost?: string;
  /** Which delegate of its source's ability this is (A13): its parts are that delegate's. */
  delegate?: string;
  /** Which jinx of the pack this is (theory J1): the Storyteller holds it, and its parts are the jinx's. */
  jinx?: string;
  /** A compound ability whose making has been judged: its delegates were made then, or never will be (A13). */
  judged?: boolean;
};
/** One player, whoever is a character (following it), or several players under one field (theory A8). */
export type Target =
  | { kind: 'player'; id: string }
  | { kind: 'character'; character: string }
  | { kind: 'players'; ids: string[] };
export type Field = {
  id: string;
  source: string | null;
  target: Target;
  until: Until | null;
  expired: boolean;
  born: number;
  /** A droison field unless said otherwise (theory 2.4). */
  kind?: FieldKind;
  /** What other parts of its source's ability read it by (A12). */
  name?: string;
  /** A mark: the character the reminder notes (A12). */
  notes?: string;
  against?: KillCause[];
  weight?: number;
  as?: Kind[];
  /** A standing part's field: whom it is on and whether its condition holds are worked out at each settling (T5). */
  standing?: string;
  /** Its condition does not hold now, so it is not live (A7). */
  idle?: boolean;
  /** `mayRegister`: no permission but a fact. The player registers so to every reading (a Zombuul that seems dead, K4). */
  must?: boolean;
};

/** What a death was of: an ability (by its instance), the day, or nothing in the record (put in by hand). */
export type DeathCause =
  | { by: 'ability'; instance: string }
  | { by: 'execution' }
  | { by: 'exile' }
  | { by: 'outside' };
type Stamp = { tick: number; clock: Clock };
/**
 * One line of the record of the game (theory 2.3): something that happened, stamped with its tick.
 * The record only grows, and a look back reads it (D6). A choice is recorded whether or not the
 * ability was working (P1).
 */
export type Happening =
  | { event: 'died'; who: string; cause: DeathCause }
  /** A kill that ended in no death (K1). `seems`: the player lives and registers as dead from here (K4). */
  | { event: 'survived'; who: string; cause: DeathCause; seems?: boolean }
  /** `by` is whoever nominated them, if anyone. `day`: the day's execution, of which there is one (D4). */
  | { event: 'executed'; who: string; by: string | null; day?: boolean }
  /** `again`: a nomination an ability gave after the day's execution (D4c). */
  | { event: 'nominated'; by: string; whom: string; again?: boolean }
  | { event: 'voted'; by: string; on: string }
  /** A nomination closed, with its tally and what it needed then (D3, D3c). */
  | { event: 'closed'; by: string; whom: string; tally: number; threshold: number; again?: boolean }
  | { event: 'chose'; by: string; instance: string; part: string; player?: string; character?: string }
  /** A part of an ability came up and ran, working or not (P1). */
  | { event: 'called'; by: string; instance: string; part: string };
/**
 * How a player in a line of the record was when it was written. A look back reads this and not the
 * player as they are now (D6): `may` is what a permission then in force let them register as.
 */
export type Seen = {
  character: string | null;
  alignment: string | null;
  alive: boolean;
  may?: Kind[];
  seems?: boolean;
};
export type Entry = Happening & Stamp & { was?: Record<string, Seen> };

export type World = {
  players: Player[];
  instances: Instance[];
  fields: Field[];
  /** The fields in force (theory A10). Part of the state: it cannot always be read off the rest. */
  active: string[];
  clock: Clock;
  /** How many steps have been taken. No time passes inside one (theory E2). */
  tick: number;
  record: Entry[];
  serial: number;
  /** What the last mutation did, in words. */
  log: string[];
  /** Other stable sets the settling could have taken, when there was a choice. */
  alternatives: string[][];
  unsettled: boolean;
  /** What a checkpoint had to change by itself: the part of the later state not yet accounted for. */
  residual: string[];
  /** How many rounds the last step took to come to rest (theory E2). */
  rounds: number;
  /** The choices the last step turned on: answered by its mutation, or still open. */
  asked: Ask[];
  /**
   * Why the last mutation, or a choice it came with, was not taken: it asked for what the ability's
   * words do not allow (P15, P16). Nothing of what was refused was done.
   */
  refused: string | null;
  /** The side an ability has given the game to (the Klutz's choice, a Saint executed). It stays given. */
  decided: string | null;
  /** The side that has won where this step ends: the one decided, else the first win condition that holds. */
  over: string | null;
};

/** What was chosen at one place of a part: a player, a character, or nothing (declined). */
export type Answer = { player?: string; character?: string } | null;
/**
 * The Storyteller's choices inside a step, by what asks for them: `instance/part` for the choices of
 * a part the step sets off, `instance/part/either` for which of its alternatives is taken,
 * `instance/part/prevent` for whether a kill it may prevent is prevented (K3), `instance/part/registers/player`
 * for how a player appears to that part (G4), and `player/answers` for which of several abilities
 * answers a kill of that player (K4). A selection a part needs (a grant's, a belief's) follows its choices.
 */
export type Answers = Record<string, Answer[] | number>;
/** `options`: what the choice is between, in words, where it is one of several and not a player or a character. */
/** `halts`: nothing of the step follows until the choice is given, so the step is unfinished and nothing is built on it. */
export type Ask = { key: string; instance: string; part: string; open: boolean; options?: string[]; halts?: boolean };

export type Choice = { player?: string; character?: string };
type Change =
  | { type: 'addPlayer'; name: string; character: string | null }
  | { type: 'leave'; player: string }
  /** The Storyteller holds an ability (A14): a character no player is, put on the table or taken off it. */
  | { type: 'hold'; character: string }
  | { type: 'release'; instance: string }
  | { type: 'setCharacter'; player: string; character: string }
  | { type: 'setAlignment'; player: string; alignment: string }
  | { type: 'kill'; player: string; cause?: DeathCause }
  /** A part of an ability is run: a call, a permission used, or a choice its creation or a death asked for. */
  /**
   * A part is run. `with`: the other calls of the same place on the night's sheet, which are one tick
   * with it (S1): all are judged as things stood before any of them.
   */
  | {
      type: 'run';
      instance: string;
      part: string;
      choices?: Answer[];
      with?: { instance: string; part: string; choices?: Answer[] }[];
    }
  /** A step of older scenarios, refused: what a trigger does it does in the tick of its event (P11). */
  | { type: 'followUp'; instance: string; part: string; choices?: Answer[] }
  /** The day (section 17): a nomination, the votes it got (which close it), and the day's execution. */
  | { type: 'nominate'; by: string; whom: string }
  | { type: 'vote'; voters: string[] }
  /** The day's execution: of the player named, else of whoever is on the block. */
  | { type: 'execute'; player?: string }
  | { type: 'revive'; player: string }
  | { type: 'swapSeats'; a: string; b: string }
  | { type: 'act'; instance: string; action: string; choice: Choice }
  | { type: 'droison'; target: string; source: string | null; until: Until | null }
  | { type: 'endField'; field: string }
  | { type: 'clock'; to: 'night' | 'day' | 'dusk' }
  | { type: 'pick'; active: string[] }
  | { type: 'checkpoint'; label: string; seats: CheckpointSeat[] }
  /** Something said or learned that changes nothing here: a telling, a claim, a remark. `character` is whose it is about. */
  | { type: 'note'; text: string; character?: string | null };
/** One step of a scenario, with the choices the Storyteller makes inside it (theory E6). */
export type Mutation = Change & { answers?: Answers };

/**
 * A seat of a table as it was seen at some later moment (an import from the grimoire): who sat there,
 * as what, on which side, alive or not, and whether it was marked drunk or poisoned. A checkpoint
 * brings the world to agree with these, and says what it had to change that nothing before it explains.
 */
export type CheckpointSeat = {
  name: string;
  character: string | null;
  alignment: string | null;
  alive: boolean;
  droisoned: boolean;
};

export const emptyWorld = (): World => ({
  players: [],
  instances: [],
  fields: [],
  active: [],
  clock: { phase: 'setup', n: 0 },
  tick: 0,
  record: [],
  serial: 0,
  log: [],
  alternatives: [],
  unsettled: false,
  residual: [],
  rounds: 0,
  asked: [],
  refused: null,
  decided: null,
  over: null,
});
