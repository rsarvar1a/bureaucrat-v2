import type { GameSettings } from '../../../schema/core/games.sql';
import { S } from '../../../strings';

export type PresetKey = keyof typeof S.presets.catalogue;

/**
 * What a preset writes: how whispers work and how hydras appear, and nothing
 * else. Every preset writes every one of these, so applying one over another
 * leaves nothing of the first behind.
 */
export type PresetSettings = Pick<
  typeof GameSettings.$inferSelect,
  | 'whisperMode'
  | 'whispersPerDay'
  | 'asyncWhispersPerDay'
  | 'neighbourWhispers'
  | 'hydraVoice'
  | 'hydraRelay'
  | 'hydraSplits'
  | 'hydraAuthority'
  | 'hydraTown'
>;

type Whispers = Pick<PresetSettings, 'whisperMode' | 'whispersPerDay' | 'asyncWhispersPerDay' | 'neighbourWhispers'>;
type Hydras = Omit<PresetSettings, keyof Whispers>;

// A null count is "by the table" (`whispers/rules.ts`).
const STANDARD: Whispers = {
  whisperMode: 'hybrid',
  whispersPerDay: null,
  asyncWhispersPerDay: 1,
  neighbourWhispers: true,
};
// Only where every head whispers for themselves: a seat with one voice or one actor whispers as one player does.
const RAISED: Whispers = { whisperMode: 'hybrid', whispersPerDay: 5, asyncWhispersPerDay: 2, neighbourWhispers: true };

const SOLO: Hydras = {
  hydraVoice: 'separable',
  hydraRelay: 'in-place',
  hydraSplits: 'known',
  hydraAuthority: 'any',
  hydraTown: false,
};
// Hidden splits speak conjoined and from the den whatever is stored (`hydraModes`); written out so the row reads true.
const MASKED: Hydras = {
  hydraVoice: 'conjoined',
  hydraRelay: 'den',
  hydraSplits: 'hidden',
  hydraAuthority: 'any',
  hydraTown: true,
};

export const PRESETS: Record<PresetKey, PresetSettings> = {
  ravenswood: { ...STANDARD, ...SOLO },
  teensyville: { whisperMode: 'sync', whispersPerDay: 2, asyncWhispersPerDay: 0, neighbourWhispers: false, ...SOLO },
  // Ten is the most the Whispers window counts to; there is no "unlimited".
  open: { whisperMode: 'hybrid', whispersPerDay: 10, asyncWhispersPerDay: 10, neighbourWhispers: true, ...SOLO },
  townhall: { whisperMode: 'sync', whispersPerDay: 0, asyncWhispersPerDay: 0, neighbourWhispers: false, ...SOLO },
  neighbours: { whisperMode: 'sync', whispersPerDay: 0, asyncWhispersPerDay: 0, neighbourWhispers: true, ...SOLO },
  // An asynchronous game's day is its async count alone, which no table scales.
  correspondence: {
    whisperMode: 'async',
    whispersPerDay: null,
    asyncWhispersPerDay: 3,
    neighbourWhispers: true,
    ...SOLO,
  },
  anonymous: { ...STANDARD, ...MASKED },
  hydra: { ...RAISED, ...SOLO },
  conjoined: { ...STANDARD, ...SOLO, hydraVoice: 'conjoined' },
  captained: { ...STANDARD, ...SOLO, hydraAuthority: 'lead' },
  hidden: { ...STANDARD, ...MASKED },
};

export const PRESET_KEYS = Object.keys(S.presets.catalogue) as PresetKey[];

/** A stored or typed value is trusted only once it names a preset there still is. */
export const isPreset = (value: string | null | undefined): value is PresetKey =>
  value != null && Object.hasOwn(PRESETS, value);

/** Whether the bot has to speak for seats under this preset, which takes permissions it may lack. */
export const speaksForSeats = (key: PresetKey): boolean =>
  PRESETS[key].hydraSplits === 'hidden' || PRESETS[key].hydraVoice === 'conjoined';

/** Whether the settings still stand as the preset wrote them. */
export const stillPreset = (settings: PresetSettings, key: PresetKey): boolean =>
  (Object.keys(PRESETS[key]) as (keyof PresetSettings)[]).every((column) => settings[column] === PRESETS[key][column]);

/** The preset a settings row is labelled with, and whether it has been changed since; null with none. */
export const presetOf = (
  settings: PresetSettings & { preset: string | null },
): { key: PresetKey; modified: boolean } | null =>
  isPreset(settings.preset) ? { key: settings.preset, modified: !stillPreset(settings, settings.preset) } : null;

export type GroupKey = keyof typeof S.presets.groups;

/** Which presets are of which kind, each in the order it is listed. Every preset is of exactly one. */
export const GROUPS: Record<GroupKey, PresetKey[]> = {
  standard: ['ravenswood', 'teensyville', 'open'],
  correspondence: ['correspondence'],
  constrained: ['townhall', 'neighbours'],
  proxied: ['anonymous', 'hydra', 'conjoined', 'captained', 'hidden'],
};

export const GROUP_KEYS = Object.keys(S.presets.groups) as GroupKey[];

export const isGroup = (value: string | null | undefined): value is GroupKey =>
  value != null && Object.hasOwn(GROUPS, value);

export const groupOf = (key: PresetKey): GroupKey => GROUP_KEYS.find((group) => GROUPS[group].includes(key))!;

/** A kind of one preset is that preset: picking the kind picks it, and there is nothing to narrow. */
export const onlyPreset = (group: GroupKey): PresetKey | null =>
  GROUPS[group].length === 1 ? GROUPS[group][0]! : null;

type Choice<V> = { label: string; description: string; value: V };

/** The first dropdown: the kinds. */
export const groupOptions = (): Choice<GroupKey>[] =>
  GROUP_KEYS.map((group) => ({
    label: S.presets.groups[group].label,
    description: S.presets.groups[group].brief,
    value: group,
  }));

/** The second dropdown: the presets of one kind. */
export const presetOptions = (group: GroupKey): Choice<PresetKey>[] =>
  GROUPS[group].map((key) => ({
    label: S.presets.catalogue[key].label,
    description: S.presets.catalogue[key].brief,
    value: key,
  }));

/** Every preset in one list, each under its kind, for a command's choices, which cannot depend on one another. */
export const presetChoices = (): { name: string; value: PresetKey }[] =>
  GROUP_KEYS.flatMap((group) =>
    GROUPS[group].map((key) => ({
      name: S.presets.choice(S.presets.groups[group].label, S.presets.catalogue[key].label),
      value: key,
    })),
  );
