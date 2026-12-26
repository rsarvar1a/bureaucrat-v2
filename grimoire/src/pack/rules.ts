import {
  UNKNOWN,
  type Alignment,
  type Character,
  type PackAlignment,
  type PackCharacter,
  type PackType,
  type Rulepack,
  type Tone,
  type TypeRole,
} from './types';

/** An id as a script file writes it: lowercased, with everything but letters and digits dropped. */
export const normalizeId = (raw: string): string => raw.toLowerCase().replace(/[^a-z0-9]/g, '');

type Index = {
  characters: Map<string, PackCharacter>;
  types: Map<string, PackType>;
  alignments: Map<string, PackAlignment>;
  /** Every spelling of a type, to its id. */
  typeNames: Map<string, string>;
};

const indexes = new WeakMap<Rulepack, Index>();

/** A pack's parts by id, worked out once per pack. */
export const indexOf = (pack: Rulepack): Index => {
  let index = indexes.get(pack);
  if (!index) {
    const typeNames = new Map<string, string>();
    for (const type of pack.types) {
      for (const name of [type.id, type.label, type.plural, ...(type.aliases ?? [])]) {
        const key = normalizeId(name);
        if (key && !typeNames.has(key)) typeNames.set(key, type.id);
      }
    }
    index = {
      characters: new Map(pack.characters.map((character) => [character.id, character])),
      types: new Map(pack.types.map((type) => [type.id, type])),
      alignments: new Map(pack.alignments.map((alignment) => [alignment.id, alignment])),
      typeNames,
    };
    indexes.set(pack, index);
  }
  return index;
};

/** A character of the pack as a script would carry it. */
export const packCharacter = (pack: Rulepack, id: string): Character | null => {
  const found = indexOf(pack).characters.get(id);
  return found ? { id, name: found.name, team: found.type } : null;
};

export const typeOf = (pack: Rulepack, team: string | null | undefined): PackType | null =>
  (team ? indexOf(pack).types.get(team) : null) ?? null;

/** The id of the type a script file means by `raw`, or `UNKNOWN`. */
export const typeNamed = (pack: Rulepack, raw: unknown): string =>
  (typeof raw === 'string' ? indexOf(pack).typeNames.get(normalizeId(raw)) : undefined) ?? UNKNOWN;

/** What a group of one type is headed. */
export const typeLabel = (pack: Rulepack, team: string): string => typeOf(pack, team)?.plural ?? 'Other';

export const typesOf = (pack: Rulepack, role: TypeRole): PackType[] => pack.types.filter((type) => type.role === role);

export const hasRole = (pack: Rulepack, team: string | null | undefined, role: TypeRole): boolean =>
  typeOf(pack, team)?.role === role;

/** The order groups are listed in: the pack's types as it has them, then whatever it does not know. */
export const typeOrder = (pack: Rulepack): string[] => [...pack.types.map((type) => type.id), UNKNOWN];

const TONE_VAR: Record<Tone, string> = {
  good: 'var(--good)',
  outsider: 'var(--outsider)',
  minion: 'var(--minion)',
  evil: 'var(--evil)',
  traveler: 'var(--traveler)',
  accent: 'var(--gold)',
};

/** A colour for the page to draw in: the theme's, by name, before one of the pack's own. */
const painted = (part: { tone?: Tone; color?: string } | null | undefined): string | null =>
  part?.tone ? TONE_VAR[part.tone] : (part?.color ?? null);

/** The colour a type is written in, as CSS; null for one with none. */
export const typeColor = (pack: Rulepack, team: string | null | undefined): string | null =>
  painted(typeOf(pack, team));

/** What of the pack wears one of the theme's colours: its types by their plurals, and failing any, its alignments. */
export const wearersOf = (pack: Rulepack, tone: string): string[] => {
  const types = pack.types.filter((type) => type.tone === tone).map((type) => type.plural);
  return types.length > 0
    ? [...new Set(types)]
    : pack.alignments.filter((alignment) => alignment.tone === tone).map((alignment) => alignment.label);
};

export const alignmentNamed = (pack: Rulepack, id: string | null | undefined): PackAlignment | null =>
  (id ? indexOf(pack).alignments.get(id) : null) ?? null;

/** An alignment's two colours as CSS: its own (a token's rim, its glow) and the one its name is written in. */
export const alignmentColors = (
  pack: Rulepack,
  id: string | null | undefined,
): { own: string; tone: string } | null => {
  const alignment = alignmentNamed(pack, id);
  if (!alignment) return null;
  const tone = painted(alignment);
  const own = alignment.color ?? tone;
  return own ? { own, tone: tone ?? own } : null;
};

export const alignmentLabel = (pack: Rulepack, id: string | null | undefined): string =>
  alignmentNamed(pack, id)?.label ?? 'Default';

/** What a character is until someone says otherwise: its type's alignment, which may be none. */
export const defaultAlignment = (pack: Rulepack, team: string | null | undefined): Alignment | null =>
  typeOf(pack, team)?.alignment ?? null;

/**
 * What a seat is: its override, else what its character's type starts as. An override the pack
 * has no such alignment for (a seat that came from a game of another pack) counts as none.
 */
export const alignmentOf = (
  pack: Rulepack,
  character: Character | null,
  override: Alignment | null,
): Alignment | null =>
  (override !== null && alignmentNamed(pack, override) ? override : null) ?? defaultAlignment(pack, character?.team);

/**
 * A seat's override cycles through none and then each alignment in turn. It belongs to the seat
 * and not the character: set, every character offered is drawn in it and a pick keeps it.
 */
export const nextAlignment = (pack: Rulepack, stored: Alignment | null): Alignment | null => {
  const ids = pack.alignments.map((alignment) => alignment.id);
  const at = stored === null ? -1 : ids.indexOf(stored);
  return ids[at + 1] ?? null;
};

/** An alignment read back from anywhere: an id, or nothing. Which pack it is of is not asked. */
export const reviveAlignment = (raw: unknown): Alignment | null =>
  typeof raw === 'string' && /^[a-z0-9_-]{1,32}$/.test(raw) ? raw : null;

/** What there is to know of a character: the script entry's own words first, then the pack's. */
export type Described = { ability: string | null; reminders: string[]; remindersGlobal: string[]; setup: boolean };

export const describe = (pack: Rulepack, character: Character): Described => {
  const own = indexOf(pack).characters.get(character.id);
  return {
    ability: character.ability ?? own?.ability ?? null,
    reminders: character.reminders ?? own?.reminders ?? [],
    remindersGlobal: character.remindersGlobal ?? own?.remindersGlobal ?? [],
    setup: character.setup ?? own?.setup ?? false,
  };
};

const pictured = (pack: Rulepack, ref: string | undefined): string | undefined =>
  ref === undefined ? undefined : pack.images[ref];

/** What stands for a type, as an address: its `symbol`, or else its own picture. Null for neither. */
export const typeIcon = (pack: Rulepack, team: string | null | undefined): string | null =>
  pictured(pack, typeOf(pack, team)?.symbol) ?? pictured(pack, typeOf(pack, team)?.icons?.base) ?? null;

/**
 * Where a character's picture is, as addresses, best first. A script entry's own come before
 * anything: the usual one and then the flipped one, or for a `seated` type the unaligned one and
 * then one per alignment in the pack's order. Then the pack's picture of the character for this
 * alignment, its plain one, and last its type's (or, having no type the pack knows, the pack's `fallback`).
 */
export const iconsOf = (pack: Rulepack, character: Character, alignment: Alignment | null): string[] => {
  const type = typeOf(pack, character.team);
  const usual = type?.alignment ?? null;
  const found: (string | undefined)[] = [];

  if (character.image && character.image.length > 0) {
    const [first] = character.image;
    if (type?.role === 'seated') {
      const at = alignment === null ? -1 : pack.alignments.findIndex((a) => a.id === alignment);
      found.push(character.image[at + 1] ?? first);
    } else {
      found.push(alignment && usual && alignment !== usual ? (character.image[1] ?? first) : first);
    }
  }
  for (const icons of [indexOf(pack).characters.get(character.id)?.icons, type ? type.icons : pack.fallback]) {
    if (alignment) found.push(pictured(pack, icons?.byAlignment?.[alignment]));
    found.push(pictured(pack, icons?.base));
  }
  return [...new Set(found.filter((source): source is string => !!source))];
};

/**
 * The characters a table of this many players starts from, by type, before any character changes
 * the setup. `players` leaves out those in `seated` types. Null when the pack has no table or
 * the table is too small to play; past the largest row, that row holds.
 */
export const setupCounts = (pack: Rulepack, players: number): Record<string, number> | null => {
  const setup = pack.setup;
  if (!setup) return null;
  const count = Math.min(Math.floor(players), setup.max);
  if (count < setup.min) return null;
  return setup.table[String(count)] ?? null;
};

/** One of the pack's own scripts as a list of characters; ids the pack does not have are passed over. */
export const scriptCharacters = (pack: Rulepack, scriptId: string): Character[] =>
  (pack.scripts.find((script) => script.id === scriptId)?.characters ?? []).flatMap(
    (id) => packCharacter(pack, id) ?? [],
  );
