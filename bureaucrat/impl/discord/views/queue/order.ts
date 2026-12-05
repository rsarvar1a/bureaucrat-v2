/** A queue's entries as a list of ids, front first. Pure, so the pane that arranges them is tested here. */

/** `id` takes the slot `target` holds now; everything between shifts one along. */
export const moveTo = (ids: string[], id: string, target: string): string[] => {
  const to = ids.indexOf(target);
  if (to === -1 || id === target || !ids.includes(id)) return ids;

  const rest = ids.filter((other) => other !== id);
  rest.splice(to, 0, id);
  return rest;
};

/** One slot towards the front (`-1`) or the back (`1`); the ends hold. */
export const nudge = (ids: string[], id: string, by: 1 | -1): string[] => {
  const from = ids.indexOf(id);
  const to = from + by;
  if (from === -1 || to < 0 || to >= ids.length) return ids;

  const next = [...ids];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
};

export const toFront = (ids: string[], id: string): string[] =>
  ids.includes(id) ? [id, ...ids.filter((other) => other !== id)] : ids;

export const toBack = (ids: string[], id: string): string[] =>
  ids.includes(id) ? [...ids.filter((other) => other !== id), id] : ids;
