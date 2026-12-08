import { test, expect } from 'bun:test';
import {
  PRESETS,
  PRESET_KEYS,
  isPreset,
  presetOf,
  presetOptions,
  presetChoices,
  GROUPS,
  GROUP_KEYS,
  groupOf,
  groupOptions,
  onlyPreset,
  speaksForSeats,
  stillPreset,
} from '../../../impl/discord/games/presets';
import { hydraModes, townThreads } from '../../../impl/discord/games/hydra/rules';
import { budget } from '../../../impl/discord/games/whispers/rules';
import { asyncCap } from '../../../impl/discord/views/games/whispers/settings';
import { S } from '../../../strings';

const whispers = (key: (typeof PRESET_KEYS)[number], players: number) =>
  budget({ ...PRESETS[key], travelerWhispers: false, groupWhispers: false }, players);

test('every preset in the catalogue has settings, and fits a dropdown and a choice list', () => {
  expect(Object.keys(PRESETS).sort()).toEqual([...PRESET_KEYS].sort());
  expect(PRESET_KEYS.length).toBeLessThanOrEqual(24);
  for (const option of GROUP_KEYS.flatMap(presetOptions)) {
    expect(option.label.length).toBeLessThanOrEqual(100);
    expect(option.description.length).toBeLessThanOrEqual(100);
    expect(S.presets.catalogue[option.value].detail.length).toBeGreaterThan(0);
  }
});

test('every preset writes the same columns, so one replaces another whole', () => {
  const columns = Object.keys(PRESETS.ravenswood).sort();
  for (const key of PRESET_KEYS) expect(Object.keys(PRESETS[key]).sort()).toEqual(columns);
});

test('a preset stores what the game will read', () => {
  for (const key of PRESET_KEYS) {
    const preset = PRESETS[key];
    const modes = hydraModes(preset);
    expect({ voice: preset.hydraVoice, relay: preset.hydraRelay }).toEqual({ voice: modes.voice, relay: modes.relay });
    // The Whispers window never lets the async count past the day's.
    if (preset.whisperMode === 'hybrid' && preset.whispersPerDay !== null) {
      expect(preset.asyncWhispersPerDay).toBeLessThanOrEqual(asyncCap(preset.whispersPerDay));
    }
    if (preset.hydraTown) expect(townThreads(preset)).toBe(true);
  }
});

test('the whispers each preset gives', () => {
  expect(whispers('teensyville', 6)).toEqual({ total: 2, async: 0 });
  expect(PRESETS.teensyville.neighbourWhispers).toBe(false);
  expect(whispers('ravenswood', 7)).toEqual({ total: 2, async: 1 });
  expect(whispers('ravenswood', 13)).toEqual({ total: 4, async: 1 });
  expect(whispers('anonymous', 13)).toEqual(whispers('ravenswood', 13));
  expect(whispers('townhall', 12)).toEqual({ total: 0, async: 0 });
  expect(whispers('neighbours', 12)).toEqual({ total: 0, async: 0 });
  expect(PRESETS.neighbours.neighbourWhispers).toBe(true);
  expect(whispers('correspondence', 12)).toEqual({ total: 3, async: 3 });
  expect(whispers('hydra', 7).total).toBeGreaterThan(whispers('ravenswood', 15).total);
  for (const one of ['conjoined', 'captained', 'hidden'] as const) {
    expect(whispers(one, 7)).toEqual(whispers('ravenswood', 7));
  }
});

test('which presets have the bot speak for seats', () => {
  expect(PRESET_KEYS.filter(speaksForSeats).sort()).toEqual(['anonymous', 'conjoined', 'hidden']);
  expect(PRESETS.captained.hydraAuthority).toBe('lead');
  expect(PRESETS.anonymous.hydraSplits).toBe('hidden');
  expect(PRESETS.hydra.hydraSplits).toBe('known');
});

test('a preset is a label that knows when its settings have moved', () => {
  expect(isPreset('ravenswood')).toBe(true);
  expect(isPreset('toString')).toBe(false);
  expect(isPreset(null)).toBe(false);
  expect(presetOf({ ...PRESETS.ravenswood, preset: null })).toBeNull();
  expect(presetOf({ ...PRESETS.ravenswood, preset: 'gone' })).toBeNull();
  expect(presetOf({ ...PRESETS.hidden, preset: 'hidden' })).toEqual({ key: 'hidden', modified: false });
  expect(presetOf({ ...PRESETS.hidden, hydraTown: false, preset: 'hidden' })).toEqual({
    key: 'hidden',
    modified: true,
  });
  expect(stillPreset(PRESETS.hydra, 'captained')).toBe(false);
});

test('every preset is of exactly one kind, and every kind has a name', () => {
  expect(Object.keys(GROUPS).sort()).toEqual([...GROUP_KEYS].sort());
  expect(Object.values(GROUPS).flat().sort()).toEqual([...PRESET_KEYS].sort());
  for (const key of PRESET_KEYS) expect(GROUPS[groupOf(key)]).toContain(key);
  for (const option of groupOptions()) {
    expect(option.label.length).toBeLessThanOrEqual(100);
    expect(option.description.length).toBeLessThanOrEqual(100);
    expect(GROUPS[option.value].length).toBeGreaterThan(0);
  }
});

test('the kinds as asked for', () => {
  expect(GROUPS.standard).toEqual(expect.arrayContaining(['teensyville', 'ravenswood']));
  expect(GROUPS.constrained).toEqual(['townhall', 'neighbours']);
  expect(GROUPS.proxied).toEqual(['anonymous', 'hydra', 'conjoined', 'captained', 'hidden']);
  expect(onlyPreset('correspondence')).toBe('correspondence');
  expect(onlyPreset('proxied')).toBeNull();
});

test('a command lists every preset under its kind', () => {
  const choices = presetChoices();
  expect(choices.map((choice) => choice.value).sort()).toEqual([...PRESET_KEYS].sort());
  expect(choices.length).toBeLessThanOrEqual(25);
  for (const choice of choices) expect(choice.name.length).toBeLessThanOrEqual(100);
  expect(choices.find((choice) => choice.value === 'correspondence')!.name).toBe('Correspondence');
  expect(choices.find((choice) => choice.value === 'hidden')!.name).toBe('Proxied · Hidden Hydra');
});
