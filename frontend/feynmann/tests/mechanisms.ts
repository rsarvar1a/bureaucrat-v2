// A small game for the tests, apart from Clocktower: a handful of original characters, one for each
// mechanism the older `actions` model. It is also a worked example of the format.

import type { Rulepack } from '../src/pack/types';

const dusk = (count = 1) => ({ point: 'dusk' as const, count });

const BASE: Rulepack = {
  format: 'feynmann.rulepack',
  version: 1,
  id: 'mechanisms',
  name: 'Mechanisms',
  notice: 'Original characters written for Feynmann, one per mechanism.',
  types: [
    { id: 'citizen', label: 'Citizen', plural: 'Citizens', alignment: 'good', tone: 'good' },
    { id: 'outcast', label: 'Outcast', plural: 'Outcasts', alignment: 'good', tone: 'outsider' },
    { id: 'agent', label: 'Agent', plural: 'Agents', alignment: 'evil', tone: 'minion' },
    { id: 'fiend', label: 'Fiend', plural: 'Fiends', alignment: 'evil', tone: 'evil' },
  ],
  characters: [
    {
      id: 'watcher',
      name: 'Watcher',
      type: 'citizen',
      ability: 'Each night, you learn how many of your alive neighbours are evil.',
      almanac: 'Has no effect on the state. Useful as a holder that can be droisoned, killed and revived.',
    },
    {
      id: 'venomer',
      name: 'Venomer',
      type: 'agent',
      ability: 'Each night, choose a player: they are droisoned until dusk.',
      actions: [
        { id: 'poison', label: 'poison', choose: 'player', effects: [{ do: 'droison', on: 'chosen', until: dusk() }] },
      ],
    },
    {
      id: 'silencer',
      name: 'Silencer',
      type: 'citizen',
      ability: 'Once per game, choose a character: they are droisoned for 3 nights and 3 days.',
      actions: [
        {
          id: 'silence',
          label: 'silence',
          once: true,
          choose: 'character',
          effects: [{ do: 'droison', on: 'holdersOfChosen', until: dusk(3) }],
        },
      ],
    },
    {
      id: 'mimic',
      name: 'Mimic',
      type: 'citizen',
      ability:
        'Once per game, choose a character: you gain its ability. Whoever is that character is droisoned while this functions.',
      almanac:
        'A gain made while droisoned gains nothing: the choice is spent and only a pretence is left, which lapses.',
      actions: [
        {
          id: 'mimic',
          label: 'mimic',
          once: true,
          choose: 'character',
          effects: [
            { do: 'gain', binding: 'semi' },
            { do: 'droison', on: 'holdersOfChosen' },
          ],
        },
      ],
    },
    {
      id: 'reveller',
      name: 'Reveller',
      type: 'citizen',
      ability: 'Each night, choose a player (not excluding yourself): they are droisoned until dusk.',
      almanac: 'Choosing yourself shows a field that survives its own consequence.',
      actions: [
        { id: 'revel', label: 'revel', choose: 'player', effects: [{ do: 'droison', on: 'chosen', until: dusk() }] },
      ],
    },
    {
      id: 'apothecary',
      name: 'Apothecary',
      type: 'citizen',
      ability: 'You have an Agent ability.',
      almanac: 'A standing grant. Made while droisoned it is only a pretence; make it again once functional.',
      actions: [
        {
          id: 'grant',
          label: 'is granted',
          choose: 'character',
          effects: [{ do: 'grant', to: 'self', binding: 'bound' }],
        },
      ],
    },
    {
      id: 'patron',
      name: 'Patron',
      type: 'agent',
      ability: 'The Fiend has a Citizen ability, even if droisoned.',
      almanac: 'A standing grant to another player. Nothing is shown to the Fiend while the Patron is droisoned.',
      actions: [
        {
          id: 'grant',
          label: 'grants the Fiend',
          choose: 'character',
          effects: [{ do: 'grant', to: { type: 'fiend' }, binding: 'bound', ignoresOwnDroison: true }],
        },
      ],
    },
    {
      id: 'stalker',
      name: 'Stalker',
      type: 'fiend',
      ability: 'Each night, choose a player: they die.',
      actions: [{ id: 'kill', label: 'kills', choose: 'player', effects: [{ do: 'kill', on: 'chosen' }] }],
    },
    {
      id: 'martyr',
      name: 'Martyr',
      type: 'outcast',
      ability: 'Your ability works even if you are dead.',
      worksWhenDead: true,
      almanac: 'Has no effect of its own. Its instance is never a husk.',
    },
  ],
  images: {},
};

// What the Storyteller does for each on a night's sheet, and the order they wake in.
const FIRST: Record<string, string> = {
  apothecary: 'Show the Apothecary the Agent character whose ability they have.',
  patron: 'Choose a Citizen character. Show it to the Patron, then to the Fiend.',
  venomer: 'The Venomer chooses a player: they are *DROISONED* until dusk.',
  reveller: 'The Reveller chooses a player: they are *DROISONED* until dusk.',
  silencer: 'The Silencer may choose a character: whoever is it is *DROISONED*.',
  mimic: 'The Mimic may choose a character: they gain its ability, and whoever is it is *DROISONED*.',
  watcher: 'Show the Watcher how many of their alive neighbours are evil.',
};
const OTHER: Record<string, string> = { ...FIRST, stalker: 'The Stalker chooses a player: they *DIE*.' };
delete OTHER['apothecary'];
delete OTHER['patron'];
const ORDER = ['apothecary', 'patron', 'venomer', 'reveller', 'silencer', 'mimic', 'stalker', 'watcher'];

export const MECHANISMS: Rulepack = {
  ...BASE,
  characters: BASE.characters.map((c) => ({ ...c, night: { firstReminder: FIRST[c.id], otherReminder: OTHER[c.id] } })),
  scripts: [{ id: 'mechanisms', name: 'Mechanisms', characters: BASE.characters.map((c) => c.id) }],
  night: {
    first: ['dusk', ...ORDER.filter((id) => FIRST[id]), 'dawn'],
    other: ['dusk', ...ORDER.filter((id) => OTHER[id]), 'dawn'],
    markers: {
      dusk: { name: 'Dusk', first: 'Check that all eyes are closed.', other: 'Check that all eyes are closed.' },
      dawn: { name: 'Dawn', first: 'Wake the town.', other: 'Wake the town, and say who died.' },
    },
  },
};
