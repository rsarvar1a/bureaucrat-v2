import {
  UNKNOWN,
  type Character,
  type ParsedScript,
  type SheetPack,
  type SheetPackCharacter,
  type SheetType,
} from './types';

/** An id as a script file writes it: lowercased, with everything but letters and digits dropped. */
export const normalizeId = (raw: string): string => raw.toLowerCase().replace(/[^a-z0-9]/g, '');

type Index = {
  characters: Map<string, SheetPackCharacter>;
  types: Map<string, SheetType>;
  /** Every spelling of a type, to its id. */
  typeNames: Map<string, string>;
};

const indexes = new WeakMap<SheetPack, Index>();

/** A pack's parts by id, worked out once per pack. */
export const sheetIndex = (pack: SheetPack): Index => {
  let index = indexes.get(pack);
  if (!index) {
    const typeNames = new Map<string, string>();
    for (const type of pack.types) {
      for (const name of [type.id, type.label, type.plural ?? '', ...(type.aliases ?? [])]) {
        const key = normalizeId(name);
        if (key && !typeNames.has(key)) typeNames.set(key, type.id);
      }
    }
    index = {
      characters: new Map(pack.characters.map((character) => [character.id, character])),
      types: new Map(pack.types.map((type) => [type.id, type])),
      typeNames,
    };
    indexes.set(pack, index);
  }
  return index;
};

/** A character of the pack as a script would carry it. */
export const packCharacter = (pack: SheetPack, id: string): Character | null => {
  const found = sheetIndex(pack).characters.get(id);
  return found ? { id, name: found.name, team: found.type } : null;
};

/** The id of the type a script file means by `raw`, or `UNKNOWN`. */
export const typeNamed = (pack: SheetPack, raw: unknown): string =>
  (typeof raw === 'string' ? sheetIndex(pack).typeNames.get(normalizeId(raw)) : undefined) ?? UNKNOWN;

/** What a group of one type is headed. */
export const typeLabel = (pack: SheetPack, team: string): string => {
  const type = sheetIndex(pack).types.get(team);
  return type?.plural ?? type?.label ?? 'Other';
};

/** The order groups are listed in: the pack's types as it has them, then whatever it does not know. */
export const typeOrder = (pack: SheetPack): string[] => [...pack.types.map((type) => type.id), UNKNOWN];

/** A character's ability: the script entry's own words first, then the pack's. */
export const abilityOf = (pack: SheetPack, character: Character): string | null =>
  character.ability ?? sheetIndex(pack).characters.get(character.id)?.ability ?? null;

/**
 * A character by id: the script's own entry first, then the pack's, so one brought in from
 * outside the script still has a name and a type.
 */
export type Lookup = (id: string | null | undefined) => Character | null;

export const lookupFor = (pack: SheetPack, script: ParsedScript): Lookup => {
  const onScript = new Map(script.characters.map((c) => [c.id, c]));
  return (id) => (id ? (onScript.get(id) ?? packCharacter(pack, id)) : null);
};

export type TeamGroup = { team: string; characters: Character[] };

/** Characters grouped by type in the pack's order, empty groups left out. */
export const groupByTeam = (
  pack: SheetPack,
  characters: Character[],
  teams: readonly string[] = typeOrder(pack),
): TeamGroup[] =>
  teams
    .map((team) => ({ team, characters: characters.filter((c) => c.team === team) }))
    .filter((group) => group.characters.length > 0);

/** A list of the pack's own characters as a script; ids the pack does not have are passed over. */
export const listedScript = (
  pack: SheetPack,
  name: string | null,
  ids: readonly string[],
  author: string | null = null,
): ParsedScript => ({
  name,
  author,
  characters: ids.flatMap((id) => packCharacter(pack, id) ?? []),
  nights: null,
});
