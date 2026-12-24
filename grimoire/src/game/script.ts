import { hasRole, packCharacter, scriptCharacters, typeOrder, typesOf } from '../pack/rules';
import { parseScript, type ParsedScript } from '../pack/script';
import type { Character, Rulepack } from '../pack/types';
import type { ScriptChoice } from './types';

const EMPTY: ParsedScript = { name: null, author: null, characters: [], nights: null };

const editions = new WeakMap<Rulepack, Map<string, ParsedScript>>();
const customs = new WeakMap<Rulepack, WeakMap<unknown[], ParsedScript>>();

/**
 * The script a game plays, parsed once per pack and choice. One of the pack's own by id (one it
 * does not have reads as its first); a stored script that no longer parses reads as empty.
 */
export const scriptOf = (pack: Rulepack, choice: ScriptChoice): ParsedScript => {
  if (choice.kind === 'edition') {
    let known = editions.get(pack);
    if (!known) editions.set(pack, (known = new Map()));
    const own = pack.scripts.find((script) => script.id === choice.edition) ?? pack.scripts[0];
    if (!own) return EMPTY;
    let script = known.get(own.id);
    if (!script) {
      script = {
        name: own.name,
        author: own.author ?? null,
        characters: scriptCharacters(pack, own.id),
        nights: null,
      };
      known.set(own.id, script);
    }
    return script;
  }
  let known = customs.get(pack);
  if (!known) customs.set(pack, (known = new WeakMap()));
  let script = known.get(choice.raw);
  if (!script) {
    const parsed = parseScript(choice.raw, pack);
    script = parsed.ok ? parsed.script : EMPTY;
    known.set(choice.raw, script);
  }
  return script;
};

export const scriptName = (pack: Rulepack, choice: ScriptChoice): string =>
  scriptOf(pack, choice).name ?? 'Custom script';

/**
 * What a game's script is called, without its rulepack at hand: a loaded script by the name it
 * gives itself, one of the pack's own by the name in `scripts` (what a list of packs keeps).
 */
export const scriptTitle = (choice: ScriptChoice, scripts: readonly { id: string; name: string }[] = []): string => {
  if (choice.kind === 'edition') {
    return (scripts.find((script) => script.id === choice.edition) ?? scripts[0])?.name ?? choice.edition;
  }
  const meta = choice.raw.find(
    (entry) => !!entry && typeof entry === 'object' && (entry as { id?: unknown }).id === '_meta',
  ) as { name?: unknown } | undefined;
  return typeof meta?.name === 'string' && meta.name.trim() ? meta.name.trim() : 'Custom script';
};

/**
 * A character by id: the script's own entry first, then the pack's, so one brought in from
 * outside the script still has a name and a type.
 */
export type Lookup = (id: string | null | undefined) => Character | null;

export const lookupFor = (pack: Rulepack, script: ParsedScript): Lookup => {
  const onScript = new Map(script.characters.map((c) => [c.id, c]));
  return (id) => (id ? (onScript.get(id) ?? packCharacter(pack, id)) : null);
};

export type TeamGroup = { team: string; characters: Character[] };

/** Characters grouped by type in the pack's order, empty groups left out. */
export const groupByTeam = (
  pack: Rulepack,
  characters: Character[],
  teams: readonly string[] = typeOrder(pack),
): TeamGroup[] =>
  teams
    .map((team) => ({ team, characters: characters.filter((c) => c.team === team) }))
    .filter((group) => group.characters.length > 0);

/** The types a player's token is dealt from. */
export const dealtTypes = (pack: Rulepack): string[] => typesOf(pack, 'dealt').map((type) => type.id);

/** Whether a character holds a seat: anything but one of an `extra` type. */
export const holdsSeat = (pack: Rulepack, character: Character): boolean => !hasRole(pack, character.team, 'extra');

/** Every character of an `extra` type there is to choose from: the script's own first, then the pack's. */
export const npcChoices = (pack: Rulepack, script: ParsedScript): Character[] => {
  const own = script.characters.filter((c) => hasRole(pack, c.team, 'extra'));
  const seen = new Set(own.map((c) => c.id));
  const rest = pack.characters
    .filter((c) => hasRole(pack, c.type, 'extra') && !seen.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, team: c.type }));
  return [...own, ...rest];
};

/** The pack's characters of `seated` types that the script does not list: any of them may still arrive at the table. */
export const otherSeated = (pack: Rulepack, script: ParsedScript): Character[] => {
  const seen = new Set(script.characters.map((c) => c.id));
  return pack.characters
    .filter((c) => hasRole(pack, c.type, 'seated') && !seen.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, team: c.type }));
};
