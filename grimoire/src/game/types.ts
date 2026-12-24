import type { Alignment } from '@clocktower/alignment';

export type { Alignment };

/** A reminder token on a seat. `character` is whose token it is, null for one typed by hand. */
export type Reminder = { id: string; character: string | null; text: string };

/**
 * `alignment` is an override: null means whatever the character's team says. A dead seat keeps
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

export const EDITIONS = ['tb', 'bmr', 'snv'] as const;
export type EditionId = (typeof EDITIONS)[number];

/** A base edition by id, or a script as it was loaded: kept raw and parsed on reading. */
export type ScriptChoice = { kind: 'edition'; edition: EditionId } | { kind: 'custom'; raw: unknown[]; source: string };

export type Night = 'first' | 'other';

export type Bluffs = [string | null, string | null, string | null];

/**
 * Everything a Storyteller keeps for one game. `npcs` are the Fabled and Loric in play, `bag`
 * the characters picked in the selection pane and how many of each.
 */
export type Game = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  script: ScriptChoice;
  seats: Seat[];
  npcs: string[];
  bluffs: Bluffs;
  bag: Record<string, number>;
  night: Night;
  grimShown: boolean;
};
