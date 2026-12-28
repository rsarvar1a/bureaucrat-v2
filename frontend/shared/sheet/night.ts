import { sheetIndex, type Lookup } from './rules';
import type { Character, ParsedScript, SheetPack } from './types';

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

const reminderOf = (pack: SheetPack, character: Character, night: Night): string | null => {
  const own = night === 'first' ? character.night?.firstReminder : character.night?.otherReminder;
  if (own !== undefined) return own;
  const notes = sheetIndex(pack).characters.get(character.id)?.night;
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
  pack: SheetPack,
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

/** Whether there is a night to keep an order of: the pack has one, or the script brings its own. */
export const hasNight = (pack: SheetPack, script: ParsedScript): boolean =>
  !!pack.night ||
  !!script.nights ||
  script.characters.some((c) => c.night?.first !== undefined || c.night?.other !== undefined);

/**
 * The script with whatever is at the table but not on it added: an extra, a latecomer from
 * another script. They wake in the pack's order like anything else.
 */
const withGuests = (script: ParsedScript, held: readonly string[], lookup: Lookup): ParsedScript => {
  const onScript = new Set(script.characters.map((c) => c.id));
  const guests = held.filter((id) => !onScript.has(id)).flatMap((id) => lookup(id) ?? []);
  return guests.length > 0 ? { ...script, characters: [...script.characters, ...guests] } : script;
};

// A script that numbers its own nights cannot place a guest from the pack; leave the guests out then.
const orderOf = (
  pack: SheetPack,
  script: ParsedScript,
  held: readonly string[],
  lookup: Lookup,
  night: Night,
  inPlay: boolean,
) => {
  const only = inPlay ? held : null;
  const full = nightOrder(pack, withGuests(script, held, lookup), night, only);
  return full.ok ? full : nightOrder(pack, script, night, only);
};

/**
 * Each held character's place in tonight's order, counting only those at the table: the number
 * a token carries. Empty when there is no order to give (see `nightOrder`).
 */
export const wakeOrder = (
  pack: SheetPack,
  script: ParsedScript,
  night: Night,
  held: readonly string[],
  lookup: Lookup,
): Map<string, number> => {
  const order = orderOf(pack, script, held, lookup, night, true);
  const places = new Map<string, number>();
  if (!order.ok) return places;
  for (const entry of order.entries) if (!entry.marker) places.set(entry.id, places.size + 1);
  return places;
};

export type SheetEntry = NightEntry;
export type NightSheet = { ok: true; entries: SheetEntry[] } | { ok: false; reason: string };

const WHY = {
  mixed:
    "This script mixes the rulepack's characters with ones of its own that carry their own night priorities, so there is no single order to give. Add firstNight and otherNight lists to its _meta.",
  unspecced: 'A character on this script acts at night but nothing says when, so the order cannot be worked out.',
};

/**
 * The sheet for one night: the whole script's, with whatever else is at the table added. Which of
 * its characters are at the table is for whoever draws it to show.
 */
export const nightSheet = (
  pack: SheetPack,
  script: ParsedScript,
  night: Night,
  held: readonly string[],
  lookup: Lookup,
): NightSheet => {
  const order = orderOf(pack, script, held, lookup, night, false);
  if (!order.ok) return { ok: false, reason: WHY[order.reason] };
  return order;
};
