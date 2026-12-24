import jinxes from './data/jinxes.json';
import type { Character } from './characters';

/** Two characters of one script and what happens when both are on it. */
export type Jinx = { a: string; b: string; reason: string };

/**
 * The jinxes between the characters of a script: the official ones whose two characters are both
 * on it, and whatever a homebrew entry states for itself. A pair an entry restates replaces the
 * official wording, and a pair is listed once whichever side names it.
 */
export const jinxesFor = (characters: Character[]): Jinx[] => {
  const onScript = new Set(characters.map((c) => c.id));
  const found = new Map<string, Jinx>();
  const put = (a: string, b: string, reason: string) => {
    if (a === b || !onScript.has(a) || !onScript.has(b)) return;
    found.set([a, b].sort().join('+'), { a, b, reason });
  };

  for (const entry of jinxes) for (const jinx of entry.jinx) put(entry.id, jinx.id, jinx.reason);
  for (const character of characters)
    for (const jinx of character.jinxes ?? []) put(character.id, jinx.id, jinx.reason);
  return [...found.values()];
};

/** The jinxes a character owns (the side that states them), from a script's `jinxesFor`. */
export const jinxesOwnedBy = (jinxes: Jinx[], id: string): Jinx[] => jinxes.filter((jinx) => jinx.a === id);
