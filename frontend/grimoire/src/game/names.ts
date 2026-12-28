/**
 * Names as they are typed into the seats pane: one to a bubble. Pure, so the pane only draws.
 */

/** What may be typed into one name: anything but the whitespace that is not a space. */
export const typedName = (text: string): string => text.replace(/[^\S ]+/g, '');

/** A finished name: trimmed, with runs of spaces closed up. */
export const finishedName = (text: string): string => typedName(text).replace(/ {2,}/g, ' ').trim();

/** Whether pasted text is several names rather than one: it has a line break, a tab or a comma. */
export const isSeveral = (text: string): boolean => /[\n\r\t,;]/.test(text);

/** The names in a pasted list, one to a line or separated by commas, tabs or semicolons. */
export const splitNames = (text: string): string[] =>
  text
    .split(/[\n\r\t,;]+/)
    .map(finishedName)
    .filter(Boolean);

/** `list` with the item at `from` put at `to`. */
export const moved = <T>(list: readonly T[], from: number, to: number): T[] => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
};

export type Box = { left: number; right: number; top: number; bottom: number };

/**
 * Where a bubble dragged to `point` goes, among bubbles that wrap onto lines: the place of the
 * one the pointer is over, once it is past that one's middle on the way there, so that two of
 * different widths do not trade places back and forth under a still pointer. Null leaves it be.
 */
export const reorderTo = (boxes: readonly Box[], from: number, point: { x: number; y: number }): number | null => {
  const own = boxes[from];
  if (!own) return null;
  const over = boxes.findIndex(
    (box) => point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom,
  );
  if (over < 0 || over === from) return null;
  const box = boxes[over]!;
  const sameLine = box.top < own.bottom && box.bottom > own.top;
  if (!sameLine) return over;
  const middle = (box.left + box.right) / 2;
  return (over > from ? point.x > middle : point.x < middle) ? over : null;
};
