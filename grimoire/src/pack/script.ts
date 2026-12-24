import { indexOf, normalizeId, typeNamed } from './rules';
import { UNKNOWN, type Character, type JinxNote, type NightNotes, type Rulepack } from './types';

/** An explicit order per night, by character id: the shape of a script's `_meta.firstNight`/`otherNight`. */
export type NightsJson = { firstNight: string[] | null; otherNight: string[] | null };

/**
 * `nights` is the order `_meta` gives, when it gives one; `rules` is the script's own rules, as
 * `_meta` states them, in its order.
 */
export type ParsedScript = {
  name: string | null;
  author: string | null;
  characters: Character[];
  nights: NightsJson | null;
  rules?: string[];
};

export type ParseResult = { ok: true; script: ParsedScript } | { ok: false; reason: string };

const asString = (raw: unknown): string | null => (typeof raw === 'string' && raw.trim() ? raw.trim() : null);

const asIds = (raw: unknown): string[] | null =>
  Array.isArray(raw) && raw.every((x) => typeof x === 'string') ? raw.map(normalizeId).filter(Boolean) : null;

// Only what the entry states: a character with a priority of 0 does not act, and one saying
// nothing about a night leaves it to the pack.
const nightNotes = (record: Record<string, unknown>): NightNotes | undefined => {
  const notes: NightNotes = {};
  if (typeof record['firstNight'] === 'number' && record['firstNight'] > 0) notes.first = record['firstNight'];
  if (typeof record['otherNight'] === 'number' && record['otherNight'] > 0) notes.other = record['otherNight'];
  if (typeof record['firstNightReminder'] === 'string') notes.firstReminder = record['firstNightReminder'];
  if (typeof record['otherNightReminder'] === 'string') notes.otherReminder = record['otherNightReminder'];
  return Object.keys(notes).length > 0 ? notes : undefined;
};

const asStrings = (raw: unknown): string[] | null =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : null;

const asJinxes = (raw: unknown): JinxNote[] | null => {
  if (!Array.isArray(raw)) return null;
  const jinxes: JinxNote[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { id, reason } = item as Record<string, unknown>;
    if (typeof id === 'string' && typeof reason === 'string') jinxes.push({ id: normalizeId(id), reason });
  }
  return jinxes;
};

// What an entry says of itself beyond its name and type. Absent stays absent, so a character of
// the pack written as an object still falls through to the pack.
const ownWords = (record: Record<string, unknown>): Partial<Character> => {
  const ability = asString(record['ability']);
  const reminders = asStrings(record['reminders']);
  const remindersGlobal = asStrings(record['remindersGlobal']);
  const image = typeof record['image'] === 'string' ? [record['image']] : asStrings(record['image']);
  const jinxes = asJinxes(record['jinxes']);
  return {
    ...(ability ? { ability } : {}),
    ...(reminders ? { reminders } : {}),
    ...(remindersGlobal ? { remindersGlobal } : {}),
    ...(image && image.length > 0 ? { image } : {}),
    ...(typeof record['setup'] === 'boolean' ? { setup: record['setup'] } : {}),
    ...(jinxes && jinxes.length > 0 ? { jinxes } : {}),
  };
};

/**
 * A script file: an array whose items are character ids or objects carrying at least an `id`,
 * with an optional `_meta` entry for the script's name and author. An id the pack has is that
 * character; an object may describe one it does not, its `team` being one of the pack's types.
 * Permissive about everything else, since the format has grown by accretion; strict about the one
 * thing that matters, which is that every entry names a character.
 */
export const parseScript = (raw: unknown, pack: Rulepack): ParseResult => {
  if (!Array.isArray(raw)) return { ok: false, reason: 'Expected a JSON array of characters.' };

  const known = indexOf(pack).characters;
  let name: string | null = null;
  let author: string | null = null;
  let nights: NightsJson | null = null;
  let rules: string[] = [];
  const seen = new Map<string, Character>();

  for (const [index, entry] of raw.entries()) {
    if (typeof entry === 'string') {
      const id = normalizeId(entry);
      if (!id) return { ok: false, reason: `Entry ${index + 1} is an empty id.` };
      const own = known.get(id);
      if (!seen.has(id)) {
        seen.set(id, own ? { id, name: own.name, team: own.type } : { id, name: entry, team: UNKNOWN });
      }
      continue;
    }

    if (!entry || typeof entry !== 'object') return { ok: false, reason: `Entry ${index + 1} is not a character.` };

    const record = entry as Record<string, unknown>;
    const rawId = asString(record['id']);
    if (!rawId) return { ok: false, reason: `Entry ${index + 1} has no id.` };

    if (rawId === '_meta') {
      name = asString(record['name']);
      author = asString(record['author']);
      const firstNight = asIds(record['firstNight']);
      const otherNight = asIds(record['otherNight']);
      if (firstNight || otherNight) nights = { firstNight, otherNight };
      // The script tool's name for a script's own rules is the character that carries them there.
      rules = (asStrings(record['rules']) ?? asStrings(record['bootlegger']) ?? []).map((rule) => rule.trim());
      continue;
    }

    const id = normalizeId(rawId);
    if (seen.has(id)) continue;

    const own = known.get(id);
    const night = nightNotes(record);
    seen.set(id, {
      id,
      name: asString(record['name']) ?? own?.name ?? rawId,
      team: record['team'] !== undefined ? typeNamed(pack, record['team']) : (own?.type ?? UNKNOWN),
      ...(night ? { night } : {}),
      ...ownWords(record),
    });
  }

  return {
    ok: true,
    script: { name, author, characters: [...seen.values()], nights, ...(rules.length > 0 ? { rules } : {}) },
  };
};
