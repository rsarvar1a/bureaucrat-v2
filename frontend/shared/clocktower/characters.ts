import roles from './data/roles.json';

export type Team = 'townsfolk' | 'outsider' | 'minion' | 'demon' | 'traveler' | 'fabled' | 'loric';

/** What a character does at night, when the script says: a wake-up priority and a Storyteller reminder per night. */
export type NightNotes = { first?: number; other?: number; firstReminder?: string; otherReminder?: string };

/** A jinx as a script entry states it: the other character and what the pair does. */
export type JinxNote = { id: string; reason: string };

/**
 * `night` and everything after it are what a script entry says of itself, which is how a homebrew
 * character is described at all; an official one leaves them out and `OFFICIAL` answers instead
 * (`describe`). `image` is one icon or several: the usual one and the other alignment's, or for a
 * Traveller the unaligned, good and evil ones.
 */
export type Character = {
  id: string;
  name: string;
  team: Team | 'unknown';
  night?: NightNotes;
  ability?: string;
  reminders?: string[];
  remindersGlobal?: string[];
  image?: string[];
  setup?: boolean;
  jinxes?: JinxNote[];
};

/** `edition` is the release data's: `tb`, `bmr`, `snv`, `carousel` for the experimental set, `fabled`, `loric`. */
export type Official = {
  name: string;
  team: Team;
  edition: string;
  ability: string;
  reminders: string[];
  remindersGlobal: string[];
  setup: boolean;
  firstNightReminder?: string;
  otherNightReminder?: string;
};

/** The script tool's id for a character: its name, lowercased, with everything but letters and digits dropped. */
export const normalizeId = (raw: string): string => raw.toLowerCase().replace(/[^a-z0-9]/g, '');

const teamOf = (raw: string): Team => (raw === 'traveller' ? 'traveler' : (raw as Team));

/** Every official character, from the release data (see `data/README.md`). */
export const OFFICIAL: Record<string, Official> = Object.fromEntries(
  roles.map((role) => [
    role.id,
    {
      name: role.name,
      team: teamOf(role.team),
      edition: role.edition,
      ability: role.ability,
      reminders: role.reminders,
      remindersGlobal: 'remindersGlobal' in role && role.remindersGlobal ? role.remindersGlobal : [],
      setup: role.setup,
      ...('firstNightReminder' in role && role.firstNightReminder
        ? { firstNightReminder: role.firstNightReminder }
        : {}),
      ...('otherNightReminder' in role && role.otherNightReminder
        ? { otherNightReminder: role.otherNightReminder }
        : {}),
    },
  ]),
);

export const TEAM_ORDER: readonly (Team | 'unknown')[] = [
  'townsfolk',
  'outsider',
  'minion',
  'demon',
  'traveler',
  'fabled',
  'loric',
  'unknown',
];

export const TEAM_LABEL: Record<Team | 'unknown', string> = {
  townsfolk: 'Townsfolk',
  outsider: 'Outsiders',
  minion: 'Minions',
  demon: 'Demons',
  traveler: 'Travelers',
  fabled: 'Fabled',
  loric: 'Loric',
  unknown: 'Other',
};

/** What the Storyteller needs to know of a character: the entry's own words first, then the official ones. */
export type Described = { ability: string | null; reminders: string[]; remindersGlobal: string[]; setup: boolean };

export const describe = (character: Character): Described => {
  const official = OFFICIAL[character.id];
  return {
    ability: character.ability ?? official?.ability ?? null,
    reminders: character.reminders ?? official?.reminders ?? [],
    remindersGlobal: character.remindersGlobal ?? official?.remindersGlobal ?? [],
    setup: character.setup ?? official?.setup ?? false,
  };
};

/** An official character as a script would carry it. */
export const officialCharacter = (id: string): Character | null => {
  const official = OFFICIAL[id];
  return official ? { id, name: official.name, team: official.team } : null;
};

/** Every official character of one edition (`tb`, `bmr`, `snv`, `carousel`, `fabled`, `loric`), in the data's order. */
export const editionCharacters = (edition: string): Character[] =>
  Object.entries(OFFICIAL)
    .filter(([, role]) => role.edition === edition)
    .map(([id, role]) => ({ id, name: role.name, team: role.team }));
