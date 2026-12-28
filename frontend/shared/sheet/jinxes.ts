import { sheetIndex } from './rules';
import type { Character, SheetPack } from './types';

/** Two characters of one script and what happens when both are on it. */
export type Jinx = { a: string; b: string; reason: string };

/**
 * The jinxes between the characters of a script: the pack's own whose two characters are both on
 * it, and whatever a script entry states for itself. A pair an entry restates replaces the pack's
 * wording, and a pair is listed once whichever side names it.
 */
export const jinxesFor = (pack: SheetPack, characters: Character[]): Jinx[] => {
  const onScript = new Set(characters.map((c) => c.id));
  const found = new Map<string, Jinx>();
  const put = (a: string, b: string, reason: string) => {
    if (a === b || !onScript.has(a) || !onScript.has(b)) return;
    found.set([a, b].sort().join('+'), { a, b, reason });
  };

  // By the owner's id, so the sheet reads the same whatever order a script lists its characters in.
  const known = [...sheetIndex(pack).characters.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const character of known) for (const jinx of character.jinxes ?? []) put(character.id, jinx.id, jinx.reason);
  for (const character of characters)
    for (const jinx of character.jinxes ?? []) put(character.id, jinx.id, jinx.reason);
  return [...found.values()];
};

/** The jinxes a character owns (the side that states them), from a script's `jinxesFor`. */
export const jinxesOwnedBy = (jinxes: Jinx[], id: string): Jinx[] => jinxes.filter((jinx) => jinx.a === id);
