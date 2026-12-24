import { defaultAlignment } from '@clocktower/alignment';
import {
  editionCharacters,
  normalizeId,
  OFFICIAL,
  officialCharacter,
  TEAM_ORDER,
  type Character,
  type Team,
} from '@clocktower/characters';
import { parseScript, type ParsedScript } from '@clocktower/parse';
import type { Alignment, EditionId, ScriptChoice } from './types';

export const EDITION_NAME: Record<EditionId, string> = {
  tb: 'Trouble Brewing',
  bmr: 'Bad Moon Rising',
  snv: 'Sects & Violets',
};

const editions = new Map<EditionId, ParsedScript>();
const customs = new WeakMap<unknown[], ParsedScript>();

const EMPTY: ParsedScript = { name: null, author: null, characters: [], nights: null };

/** The script a game plays, parsed once per choice. A stored script that no longer parses reads as empty. */
export const scriptOf = (choice: ScriptChoice): ParsedScript => {
  if (choice.kind === 'edition') {
    let script = editions.get(choice.edition);
    if (!script) {
      script = {
        name: EDITION_NAME[choice.edition],
        author: null,
        characters: editionCharacters(choice.edition),
        nights: null,
      };
      editions.set(choice.edition, script);
    }
    return script;
  }
  let script = customs.get(choice.raw);
  if (!script) {
    const parsed = parseScript(choice.raw);
    script = parsed.ok ? parsed.script : EMPTY;
    customs.set(choice.raw, script);
  }
  return script;
};

export const scriptName = (choice: ScriptChoice): string => scriptOf(choice).name ?? 'Custom script';

/**
 * A character by id: the script's own entry first, then the official one, so a Traveller or a
 * Fabled brought in from outside the script still has a name and a team.
 */
export type Lookup = (id: string | null | undefined) => Character | null;

export const lookupFor = (script: ParsedScript): Lookup => {
  const onScript = new Map(script.characters.map((c) => [c.id, c]));
  return (id) => (id ? (onScript.get(id) ?? officialCharacter(id)) : null);
};

export type TeamGroup = { team: Team | 'unknown'; characters: Character[] };

/** Characters grouped by team in the usual order, empty teams left out. */
export const groupByTeam = (characters: Character[], teams: readonly (Team | 'unknown')[] = TEAM_ORDER): TeamGroup[] =>
  teams
    .map((team) => ({ team, characters: characters.filter((c) => c.team === team) }))
    .filter((group) => group.characters.length > 0);

/** The teams a player's token is dealt from. */
export const CORE_TEAMS = ['townsfolk', 'outsider', 'minion', 'demon'] as const satisfies readonly Team[];
export type CoreTeam = (typeof CORE_TEAMS)[number];

export const isCore = (team: Team | 'unknown'): team is CoreTeam => (CORE_TEAMS as readonly string[]).includes(team);

/** Every Fabled and Loric there is to choose from: the script's own first, then the official ones. */
export const npcChoices = (script: ParsedScript): Character[] => {
  const own = script.characters.filter((c) => c.team === 'fabled' || c.team === 'loric');
  const seen = new Set(own.map((c) => c.id));
  const official = [...editionCharacters('fabled'), ...editionCharacters('loric')].filter((c) => !seen.has(c.id));
  return [...own, ...official];
};

/** Every Traveller there is to choose from: the script's first, then the rest of the official ones. */
export const travellerChoices = (script: ParsedScript): Character[] => {
  const own = script.characters.filter((c) => c.team === 'traveler');
  const seen = new Set(own.map((c) => c.id));
  const official = Object.entries(OFFICIAL)
    .filter(([id, role]) => role.team === 'traveler' && !seen.has(id))
    .map(([id, role]) => ({ id, name: role.name, team: role.team }));
  return [...own, ...official];
};

/** What a seat is: its override, else what its character's team starts as. */
export const alignmentOf = (character: Character | null, override: Alignment | null): Alignment | null =>
  override ?? defaultAlignment(character?.team);

/**
 * Where a character's picture is, best first. The release icons are `<id>_g` and `<id>_e` for a
 * character that has an alignment and plain `<id>` for one that has none; a homebrew entry
 * brings its own, the usual one then the flipped one (for a Traveller: unaligned, good, evil).
 * A bare name is one of the bundled icons; anything with a scheme is used as it is.
 */
export const iconsOf = (character: Character, alignment: Alignment | null): string[] => {
  const team = character.team;
  const usual = defaultAlignment(team);
  const generic = team === 'unknown' ? 'custom' : team === 'traveler' ? 'traveller' : team;
  const suffix = alignment === 'good' ? '_g' : alignment === 'evil' ? '_e' : '';
  const fallback = team === 'fabled' || team === 'loric' ? [generic] : [`${generic}${suffix}`, generic];

  if (character.image && character.image.length > 0) {
    const [first, second, third] = character.image;
    const own =
      team === 'traveler'
        ? alignment === 'good'
          ? (second ?? first)
          : alignment === 'evil'
            ? (third ?? first)
            : first
        : alignment && usual && alignment !== usual
          ? (second ?? first)
          : first;
    return [own!, ...fallback];
  }
  const id = normalizeId(character.id);
  return [...new Set([`${id}${suffix}`, id, ...fallback])];
};
