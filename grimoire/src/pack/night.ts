import { indexOf } from './rules';
import type { ParsedScript } from './script';
import type { Character, Rulepack } from './types';

export type Night = 'first' | 'other';

/** One step of a night. `icon` is the address of a marker's picture, when it has one. */
export type NightEntry = { id: string; name: string; reminder: string; marker: boolean; icon?: string };

export type NightOrder =
  | { ok: true; entries: NightEntry[] }
  // `mixed`: the pack's characters and a script's own numbered ones, whose orders cannot be
  // interleaved without a list; `unspecced`: a character acts at night but nothing places it.
  | { ok: false; reason: 'mixed' | 'unspecced' };

/** Reminder text as it is shown, with the script tool's token placeholders removed. */
export const cleanReminder = (text: string): string =>
  text
    .replace(/:reminder:/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const reminderOf = (pack: Rulepack, character: Character, night: Night): string | null => {
  const own = night === 'first' ? character.night?.firstReminder : character.night?.otherReminder;
  if (own !== undefined) return own;
  const notes = indexOf(pack).characters.get(character.id)?.night;
  return (night === 'first' ? notes?.firstReminder : notes?.otherReminder) ?? null;
};

const priorityOf = (character: Character, night: Night): number | undefined =>
  night === 'first' ? character.night?.first : character.night?.other;

/**
 * The order a script wakes in at night, from the first source that has one: the script's own
 * `_meta` lists, then derived. Derived works for a script made wholly of the pack's characters
 * (the pack's order, filtered to the script) or one that numbers every character that acts (by
 * number, inside the pack's `frame`); anything in between needs a list, since the pack's
 * positions and a script's numbers are not on one scale. `held`, when given, keeps only the
 * characters among those ids; markers always show.
 */
export const nightOrder = (
  pack: Rulepack,
  script: ParsedScript,
  night: Night,
  held: readonly string[] | null = null,
): NightOrder => {
  const onScript = new Map(script.characters.map((c) => [c.id, c]));
  const markers = pack.night?.markers ?? {};
  const sheet = (night === 'first' ? pack.night?.first : pack.night?.other) ?? [];
  const fromMeta = (night === 'first' ? script.nights?.firstNight : script.nights?.otherNight) ?? null;

  let order: string[];
  if (fromMeta) order = fromMeta;
  else {
    const acting = script.characters.filter((c) => priorityOf(c, night) !== undefined || reminderOf(pack, c, night));
    const numbered = acting.filter((c) => priorityOf(c, night) !== undefined);
    const placed = acting.filter((c) => priorityOf(c, night) === undefined && sheet.includes(c.id));
    if (acting.length !== numbered.length + placed.length) return { ok: false, reason: 'unspecced' };
    if (numbered.length > 0 && placed.length > 0) return { ok: false, reason: 'mixed' };

    if (numbered.length > 0) {
      const frame = (night === 'first' ? pack.night?.frame?.first : pack.night?.frame?.other) ?? ['*'];
      const sorted = [...numbered].sort((a, b) => priorityOf(a, night)! - priorityOf(b, night)!).map((c) => c.id);
      order = (frame.includes('*') ? frame : [...frame, '*']).flatMap((id) => (id === '*' ? sorted : [id]));
    } else order = sheet.filter((id) => onScript.has(id) || id in markers);
  }

  const wanted = held ? new Set(held) : null;
  const entries: NightEntry[] = [];
  for (const id of order) {
    const marker = markers[id];
    if (marker) {
      const reminder = night === 'first' ? marker.first : marker.other;
      const icon = marker.icon === undefined ? undefined : pack.images[marker.icon];
      if (reminder) entries.push({ id, name: marker.name, reminder, marker: true, ...(icon ? { icon } : {}) });
      continue;
    }
    const character = onScript.get(id);
    if (!character || (wanted && !wanted.has(character.id))) continue;
    entries.push({
      id,
      name: character.name,
      reminder: cleanReminder(reminderOf(pack, character, night) ?? ''),
      marker: false,
    });
  }
  return { ok: true, entries };
};
