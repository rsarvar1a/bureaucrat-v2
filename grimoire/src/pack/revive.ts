import { normalizeId } from './rules';
import {
  PACK_FORMAT,
  PACK_VERSION,
  TONES,
  TYPE_ROLES,
  type Icons,
  type JinxNote,
  type PackAlignment,
  type PackCharacter,
  type PackMarker,
  type PackNight,
  type PackScript,
  type PackSetup,
  type PackType,
  type Rulepack,
  type Tone,
  type TypeRole,
} from './types';

export type Revived = { ok: true; pack: Rulepack } | { ok: false; reason: string };

type Bag = Record<string, unknown>;

const bagOf = (raw: unknown): Bag | null =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Bag) : null;

const text = (raw: unknown, max = 4000): string | undefined =>
  typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, max) : undefined;

const texts = (raw: unknown): string[] | undefined =>
  Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string' && item.trim() !== '') : undefined;

/** An id of a type, an alignment, a script or a marker: short, lowercase, no spaces. */
const slug = (raw: unknown): string | undefined => {
  const given = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return /^[a-z0-9][a-z0-9_-]{0,31}$/.test(given) ? given : undefined;
};

const hex = (raw: unknown): string | undefined =>
  typeof raw === 'string' && /^#[0-9a-f]{6}$/i.test(raw.trim()) ? raw.trim().toLowerCase() : undefined;

const tone = (raw: unknown): Tone | undefined =>
  (TONES as readonly unknown[]).includes(raw) ? (raw as Tone) : undefined;

/** A picture a page may draw: one carried in the file, or one at an address. Never anything a page would run. */
export const isPicture = (raw: unknown): raw is string =>
  typeof raw === 'string' && (/^data:image\/[a-z0-9.+-]+[;,]/i.test(raw) || /^https?:\/\/\S+$/i.test(raw));

const given = <T extends object>(part: T): T =>
  Object.fromEntries(Object.entries(part).filter(([, value]) => value !== undefined)) as T;

/**
 * A rulepack read from a file, a store or anywhere else. It is strict about what makes a pack
 * one (an id, a name, a type, a character) and says what is missing; everything else that is
 * wrong is dropped quietly, part by part, so a pack with one bad picture is a pack without it.
 */
export const revivePack = (raw: unknown): Revived => {
  const file = bagOf(raw);
  if (!file) return { ok: false, reason: 'That is not a rulepack: it is not a JSON object.' };
  if (file['format'] !== PACK_FORMAT) {
    return { ok: false, reason: `That is not a rulepack: its format is not "${PACK_FORMAT}".` };
  }
  if (typeof file['version'] === 'number' && file['version'] > PACK_VERSION) {
    return { ok: false, reason: 'That rulepack was made for a newer grimoire than this one.' };
  }
  const id = slug(file['id']);
  if (!id) return { ok: false, reason: 'That rulepack has no id (a short name in lowercase letters and digits).' };
  const name = text(file['name'], 80);
  if (!name) return { ok: false, reason: 'That rulepack has no name.' };

  const images: Record<string, string> = {};
  for (const [key, value] of Object.entries(bagOf(file['images']) ?? {})) if (isPicture(value)) images[key] = value;
  const picture = (ref: unknown): string | undefined => (typeof ref === 'string' && ref in images ? ref : undefined);

  const alignments: PackAlignment[] = [];
  for (const item of Array.isArray(file['alignments']) ? file['alignments'] : []) {
    const entry = bagOf(item);
    const alignmentId = slug(entry?.['id']);
    if (!entry || !alignmentId || alignments.some((a) => a.id === alignmentId)) continue;
    alignments.push(
      given({
        id: alignmentId,
        label: text(entry['label'], 40) ?? alignmentId,
        color: hex(entry['color']),
        tone: tone(entry['tone']),
      }),
    );
  }
  const sides = new Set(alignments.map((a) => a.id));

  const icons = (rawIcons: unknown): Icons | undefined => {
    const entry = bagOf(rawIcons);
    if (!entry) return undefined;
    const byAlignment: Record<string, string> = {};
    for (const [side, ref] of Object.entries(bagOf(entry['byAlignment']) ?? {})) {
      const found = picture(ref);
      if (sides.has(side) && found) byAlignment[side] = found;
    }
    const base = picture(entry['base']);
    if (!base && Object.keys(byAlignment).length === 0) return undefined;
    return given({ base, byAlignment: Object.keys(byAlignment).length > 0 ? byAlignment : undefined });
  };

  const types: PackType[] = [];
  for (const item of Array.isArray(file['types']) ? file['types'] : []) {
    const entry = bagOf(item);
    const typeId = slug(entry?.['id']);
    if (!entry || !typeId || typeId === 'unknown' || types.some((t) => t.id === typeId)) continue;
    const label = text(entry['label'], 40) ?? typeId;
    const side = slug(entry['alignment']);
    types.push(
      given({
        id: typeId,
        label,
        plural: text(entry['plural'], 40) ?? label,
        alignment: side && sides.has(side) ? side : null,
        role: (TYPE_ROLES as readonly unknown[]).includes(entry['role']) ? (entry['role'] as TypeRole) : 'dealt',
        tone: tone(entry['tone']),
        color: hex(entry['color']),
        icons: icons(entry['icons']),
        symbol: picture(entry['symbol']),
        aliases: texts(entry['aliases']),
      }),
    );
  }
  if (types.length === 0) return { ok: false, reason: 'That rulepack has no character types.' };
  const kinds = new Set(types.map((t) => t.id));

  const characters: PackCharacter[] = [];
  const seen = new Set<string>();
  const jinxesOf = (rawJinxes: unknown): JinxNote[] | undefined => {
    if (!Array.isArray(rawJinxes)) return undefined;
    const jinxes: JinxNote[] = [];
    for (const item of rawJinxes) {
      const entry = bagOf(item);
      const other = typeof entry?.['id'] === 'string' ? normalizeId(entry['id']) : '';
      const reason = text(entry?.['reason']);
      if (other && reason) jinxes.push({ id: other, reason });
    }
    return jinxes.length > 0 ? jinxes : undefined;
  };
  for (const item of Array.isArray(file['characters']) ? file['characters'] : []) {
    const entry = bagOf(item);
    const characterId = typeof entry?.['id'] === 'string' ? normalizeId(entry['id']) : '';
    const type = slug(entry?.['type']);
    if (!entry || !characterId || seen.has(characterId) || !type || !kinds.has(type)) continue;
    seen.add(characterId);
    const night = bagOf(entry['night']);
    const notes = given({
      firstReminder: text(night?.['firstReminder']),
      otherReminder: text(night?.['otherReminder']),
    });
    characters.push(
      given({
        id: characterId,
        name: text(entry['name'], 60) ?? characterId,
        type,
        ability: text(entry['ability']),
        reminders: texts(entry['reminders']),
        remindersGlobal: texts(entry['remindersGlobal']),
        setup: entry['setup'] === true ? true : undefined,
        night: Object.keys(notes).length > 0 ? notes : undefined,
        icons: icons(entry['icons']),
        jinxes: jinxesOf(entry['jinxes']),
      }),
    );
  }
  if (characters.length === 0) return { ok: false, reason: 'That rulepack has no characters.' };
  // A jinx with a character the pack does not have says nothing.
  for (const character of characters) {
    const jinxes = character.jinxes?.filter((jinx) => seen.has(jinx.id) && jinx.id !== character.id);
    if (jinxes && jinxes.length > 0) character.jinxes = jinxes;
    else delete character.jinxes;
  }

  const ids = (rawIds: unknown, also?: Set<string>): string[] =>
    (texts(rawIds) ?? [])
      .map((item) => (also?.has(item) ? item : normalizeId(item)))
      .filter((item) => seen.has(item) || !!also?.has(item));

  const scripts: PackScript[] = [];
  for (const item of Array.isArray(file['scripts']) ? file['scripts'] : []) {
    const entry = bagOf(item);
    const scriptId = slug(entry?.['id']);
    if (!entry || !scriptId || scripts.some((s) => s.id === scriptId)) continue;
    const listed = [...new Set(ids(entry['characters']))];
    if (listed.length === 0) continue;
    scripts.push(
      given({
        id: scriptId,
        name: text(entry['name'], 80) ?? scriptId,
        author: text(entry['author'], 80),
        color: hex(entry['color']),
        characters: listed,
      }),
    );
  }
  // A pack is always playable as it comes: with no script of its own, all of it is one.
  if (scripts.length === 0) scripts.push({ id: 'all', name, characters: characters.map((c) => c.id) });

  let setup: PackSetup | undefined;
  const rawSetup = bagOf(file['setup']);
  if (rawSetup) {
    const dealt = new Set(types.filter((t) => t.role === 'dealt').map((t) => t.id));
    const table: PackSetup['table'] = {};
    for (const [players, row] of Object.entries(bagOf(rawSetup['table']) ?? {})) {
      const count = Number(players);
      const counts = bagOf(row);
      if (!Number.isInteger(count) || count < 1 || count > 99 || !counts) continue;
      const kept: Record<string, number> = {};
      for (const type of dealt) {
        const n = counts[type];
        kept[type] = typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0;
      }
      table[String(count)] = kept;
    }
    const sizes = Object.keys(table).map(Number);
    if (sizes.length > 0) setup = { min: Math.min(...sizes), max: Math.max(...sizes), table };
  }

  let night: PackNight | undefined;
  const rawNight = bagOf(file['night']);
  if (rawNight) {
    const markers: Record<string, PackMarker> = {};
    for (const [key, value] of Object.entries(bagOf(rawNight['markers']) ?? {})) {
      const entry = bagOf(value);
      const markerId = slug(key);
      if (!entry || !markerId || seen.has(markerId) || markerId === '*') continue;
      markers[markerId] = given({
        name: text(entry['name'], 60) ?? markerId,
        icon: picture(entry['icon']),
        first: text(entry['first']) ?? null,
        other: text(entry['other']) ?? null,
      });
    }
    const marks = new Set(Object.keys(markers));
    const frame = bagOf(rawNight['frame']);
    const around = new Set([...marks, '*']);
    night = given({
      first: ids(rawNight['first'], marks),
      other: ids(rawNight['other'], marks),
      markers,
      frame: frame ? { first: ids(frame['first'], around), other: ids(frame['other'], around) } : undefined,
    });
  }

  const trays: Rulepack['trays'] = {};
  const rawTrays = bagOf(file['trays']);
  const bluffs = bagOf(rawTrays?.['bluffs']);
  if (bluffs) {
    const count = typeof bluffs['count'] === 'number' ? Math.floor(bluffs['count']) : 0;
    const of = (texts(bluffs['types']) ?? []).filter((type) => kinds.has(type));
    if (count >= 1 && count <= 12 && of.length > 0) {
      trays.bluffs = { label: text(bluffs['label'], 40) ?? 'Bluffs', count, types: of };
    }
  }
  const extras = bagOf(rawTrays?.['extras']);
  if (types.some((t) => t.role === 'extra')) trays.extras = { label: text(extras?.['label'], 40) ?? 'Extras' };

  const rawSheet = bagOf(file['sheet']);
  const heads = (ref: unknown): string | undefined => {
    const found = typeof ref === 'string' ? normalizeId(ref) : '';
    return seen.has(found) ? found : undefined;
  };
  const sheet = given({ jinxes: heads(rawSheet?.['jinxes']), rules: heads(rawSheet?.['rules']) });

  const rawLife = bagOf(file['life']);
  const life = given({
    alive: picture(rawLife?.['alive']),
    dead: picture(rawLife?.['dead']),
    spent: picture(rawLife?.['spent']),
  });

  return {
    ok: true,
    pack: given({
      format: PACK_FORMAT,
      version: PACK_VERSION,
      id,
      name,
      variant: text(file['variant'], 60),
      author: text(file['author'], 80),
      description: text(file['description'], 600),
      notice: text(file['notice'], 1200),
      alignments,
      types,
      characters,
      scripts,
      setup,
      night,
      trays: Object.keys(trays).length > 0 ? trays : undefined,
      sheet: Object.keys(sheet).length > 0 ? sheet : undefined,
      fallback: icons(file['fallback']),
      life: Object.keys(life).length > 0 ? life : undefined,
      images,
    }) as Rulepack,
  };
};

/** A rulepack from the text of a file. */
export const readPack = (given_: string): Revived => {
  let raw: unknown;
  try {
    raw = JSON.parse(given_);
  } catch {
    return { ok: false, reason: 'That is not JSON. A rulepack is a .json file.' };
  }
  return revivePack(raw);
};

/** What a list of packs says of one, without holding the pack. */
export type PackInfo = {
  /** What this printing is kept under: two packs of one id and different variants are kept side by side. */
  key: string;
  id: string;
  name: string;
  variant?: string;
  author?: string;
  description?: string;
  characters: number;
  /** Its own scripts by id, so a game's can be named without the pack at hand. */
  scripts: { id: string; name: string }[];
};

/**
 * What a pack is kept under. Packs of one id are printings of one game (the same characters,
 * drawn or worded differently) and a game of that id is a game of any of them, so a browser may
 * hold several at once and tell them apart by their variants. Another of the same id and variant
 * replaces the one that was there.
 */
export const packKey = (pack: Pick<Rulepack, 'id' | 'variant'>): string => {
  const variant = (pack.variant ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return variant ? `${pack.id}~${variant}` : pack.id;
};

export const infoOf = (pack: Rulepack): PackInfo =>
  given({
    key: packKey(pack),
    id: pack.id,
    name: pack.name,
    variant: pack.variant,
    author: pack.author,
    description: pack.description,
    characters: pack.characters.length,
    scripts: pack.scripts.map((script) => ({ id: script.id, name: script.name })),
  });

/** What a pack is called where there may be two printings of it. */
export const packTitle = (pack: { name: string; variant?: string }): string =>
  pack.variant ? `${pack.name} (${pack.variant})` : pack.name;
