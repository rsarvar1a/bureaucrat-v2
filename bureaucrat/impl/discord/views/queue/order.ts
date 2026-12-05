/**
 * Orders as lists of ids, front first: the queue's entries, and the queue
 * cards of a channel. Pure, so the panes that arrange them are tested here.
 */

/** `id` takes the place `target` holds now; everything between shifts one along. */
export const moveTo = (ids: string[], id: string, target: string): string[] => {
  const to = ids.indexOf(target);
  if (to === -1 || id === target || !ids.includes(id)) return ids;

  const rest = ids.filter((other) => other !== id);
  rest.splice(to, 0, id);
  return rest;
};

export const swap = (ids: string[], a: string, b: string): string[] => {
  const i = ids.indexOf(a);
  const j = ids.indexOf(b);
  if (i === -1 || j === -1 || i === j) return ids;

  const next = [...ids];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
};

export const toFront = (ids: string[], id: string): string[] =>
  ids.includes(id) ? [id, ...ids.filter((other) => other !== id)] : ids;

export const toBack = (ids: string[], id: string): string[] =>
  ids.includes(id) ? [...ids.filter((other) => other !== id), id] : ids;

export const sameOrder = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * A draft held in a pane's state, if it still arranges exactly what is there:
 * something added or removed since makes it stale, and the live order stands.
 */
export const draftOver = (current: string[], draft: string[] | null | undefined): string[] => {
  if (!draft || draft.length !== current.length) return current;
  const held = new Set(current);
  return new Set(draft).size === draft.length && draft.every((id) => held.has(id)) ? draft : current;
};
