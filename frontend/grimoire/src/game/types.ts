import type { Alignment } from '../pack/types';

export type { Alignment };

/** A reminder token on a seat. `character` is whose token it is, null for one typed by hand. */
export type Reminder = { id: string; character: string | null; text: string };

/**
 * `alignment` is an override: null means whatever the character's type says. A dead seat keeps
 * one vote until `voteUsed`.
 */
export type Seat = {
  id: string;
  name: string;
  pronouns: string;
  character: string | null;
  alignment: Alignment | null;
  dead: boolean;
  voteUsed: boolean;
  reminders: Reminder[];
};

/**
 * What is drawn behind the ring: a picture at an address, fetched as it is shown, or one kept in
 * this browser (`store/assets.ts`), named by its id. The picture itself is never in the game.
 */
export type Background = { kind: 'url'; url: string } | { kind: 'asset'; id: string };

/** A line the Storyteller keeps beside the game. */
export type Note = { id: string; text: string };

/**
 * One of the rulepack's own scripts by its id there (`edition` is the name the file format has
 * always had for it), or a script as it was loaded: kept raw and parsed on reading.
 */
export type ScriptChoice = { kind: 'edition'; edition: string } | { kind: 'custom'; raw: unknown[]; source: string };

export type Night = 'first' | 'other';

/** One seat as the reveal tells it: a token that may differ from the true one, face down until flipped, and reminders of its own. */
export type RevealSeat = {
  character: string | null;
  alignment: Alignment | null;
  shown: boolean;
  reminders: Reminder[];
};

/**
 * The end of the game, told one token at a time on a table of its own: nothing done here touches
 * the seats. `on` is whether the page is showing it; `result` is who is written in the middle as
 * having won.
 */
export type Reveal = { on: boolean; seats: Record<string, RevealSeat>; result: Alignment | null };

/** The characters in the bluff tray, place by place; a place past the end is empty. */
export type Bluffs = (string | null)[];

/**
 * Everything a Storyteller keeps for one game. `pack` is the id of the rulepack it is a game of:
 * every character, type and alignment named here is one of that pack's. `npcs` are the characters
 * of its `extra` types in play, `bag` the characters picked in the selection pane and how many
 * of each, `notes` the Storyteller's own.
 */
export type Game = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  pack: string;
  script: ScriptChoice;
  seats: Seat[];
  npcs: string[];
  bluffs: Bluffs;
  bag: Record<string, number>;
  notes: Note[];
  background: Background | null;
  night: Night;
  grimShown: boolean;
  reveal: Reveal | null;
};
