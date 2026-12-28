// What the Clocktower abilities do, in the vocabulary of src/pack/ability.ts. One entry per character
// id; a character with none is notes only. Each follows its row in the table of roles of the formal
// theory (docs/causal/theory.md, section 9) or its formal almanac entry, and a part the vocabulary
// cannot say is a `note`. What a player is told is always a note: the engine keeps no beliefs.

import type { Until } from '../src/engine/types';
import type { Alteration, Cause, Choice, Delegate, Effect, Jinx, Part, Test, Who, Win } from '../src/pack/ability';

const dusk = (count = 1): Until => ({ point: 'dusk', count }),
  dawn = (count = 1): Until => ({ point: 'day', count });
const DEMON: Cause = { ability: { type: 'demon' } };
const ALIVE: Test = { is: { alive: true } },
  DEAD: Test = { is: { alive: false } },
  NOT_SELF: Test = { not: { same: ['it', 'holder'] } },
  SELF: Test = { same: ['it', 'holder'] },
  PLAYS: Test = { not: { is: { type: 'traveler' } } };
const GOOD: Test = { is: { alignment: 'good' } },
  EVIL: Test = { is: { alignment: 'evil' } },
  ANYONE: Test = { any: [ALIVE, DEAD] };
/** Of the holder's side, and of the other one. */
const sided = (holder: Test, it: Test): Test => ({ all: [{ ...holder, of: 'holder' } as Test, it] });
const ALLY: Test = { any: [sided(GOOD, GOOD), sided(EVIL, EVIL)] },
  FOE: Test = { any: [sided(GOOD, EVIL), sided(EVIL, GOOD)] };
const TWIN: Who = { marked: 'twin' };
const player = (among?: Test, optional = false): Choice => ({
  by: 'holder',
  of: 'player',
  ...(among ? { among } : {}),
  ...(optional ? { optional } : {}),
});
const storyteller = (among?: Test, optional = false): Choice => ({ ...player(among, optional), by: 'storyteller' });
const kill = (on: Who = 'chosen'): Effect => ({ do: 'kill', on });
const droison = (on: Who, until: Until | null = null): Effect => ({ do: 'field', kind: 'droison', on, until });
const told = (id: string, when: Part['when'], note: string): Part => ({ id, when, note });
const CREATION = { kind: 'creation' } as const,
  NIGHT = { kind: 'night' } as const,
  LATER = { kind: 'night', nights: 'later' } as const,
  STANDING = { kind: 'standing' } as const;
/** The plain Demon's kill: each night but the first, a player dies. */
const attack = (more: Partial<Part> = {}): Part => ({
  id: 'kill',
  label: 'kills',
  when: LATER,
  choose: [player()],
  effects: [kill()],
  ...more,
});
/**
 * The Al-Hadikhia's three, each choosing to live or to die: one who lives is alive, one who dies is
 * dead, and if all three live all three die. One alternative for each way it can fall out.
 */
const LIVE_OR_DIE: Effect[][] = [0, 1, 2, 3, 4, 5, 6, 7].map((ways) =>
  ways === 0
    ? [0, 1, 2].map((at): Effect => kill({ chosen: at }))
    : [0, 1, 2].map((at): Effect => ((ways >> at) & 1 ? kill({ chosen: at }) : { do: 'revive', on: { chosen: at } })),
);
/** The player the last execution killed. */
const EATEN: Who = { last: { event: 'died', cause: 'execution', since: 'ever' } };

export const ABILITIES: Record<string, Part[]> = {
  // Droison
  poisoner: [{ id: 'poison', label: 'poisons', when: NIGHT, choose: [player()], effects: [droison('chosen', dusk())] }],
  widow: [
    {
      id: 'poison',
      label: 'poisons',
      when: { kind: 'night', nights: 'first' },
      once: true,
      choose: [player()],
      effects: [droison('chosen')],
      note: 'Sees the Grimoire. One good player learns a Widow is in play.',
    },
  ],
  courtier: [
    {
      id: 'drunk',
      label: 'makes drunk',
      when: NIGHT,
      once: true,
      choose: [{ by: 'holder', of: 'character', optional: true }, storyteller({ same: ['it', { holding: 'chosen' }] })],
      effects: [droison({ chosen: 1 }, dusk(3))],
    },
  ],
  sailor: [
    {
      id: 'drink',
      label: 'drinks with',
      when: NIGHT,
      choose: [player(ALIVE)],
      effects: [{ do: 'either', options: [[droison('holder', dusk())], [droison('chosen', dusk())]] }],
    },
    { id: 'safe', when: STANDING, effects: [{ do: 'field', kind: 'protected', on: 'holder' }] },
  ],
  innkeeper: [
    {
      id: 'shelter',
      label: 'shelters',
      when: LATER,
      choose: [player(), player()],
      effects: [
        { do: 'field', kind: 'protected', on: 'chosen', until: dawn() },
        { do: 'field', kind: 'protected', on: { chosen: 1 }, until: dawn() },
        { do: 'either', options: [[droison('chosen', dusk())], [droison({ chosen: 1 }, dusk())]] },
      ],
    },
  ],
  philosopher: [
    {
      id: 'choose',
      label: 'chooses',
      when: NIGHT,
      once: true,
      choose: [{ by: 'holder', of: 'character', from: { alignment: 'good' }, optional: true }],
      effects: [
        { do: 'gain', ability: 'chosen', binding: 'semi' },
        { do: 'field', kind: 'droison', on: { holding: 'chosen' }, follows: true },
      ],
    },
  ],
  nodashii: [
    attack(),
    {
      id: 'poison',
      when: STANDING,
      effects: [droison({ neighbours: { of: 'holder', where: { registers: { type: 'townsfolk' } } } })],
    },
  ],
  pukka: [
    {
      id: 'poison',
      label: 'poisons',
      when: NIGHT,
      choose: [player()],
      effects: [
        kill({ marked: 'poisoned' }),
        { do: 'endFields', name: 'poisoned' },
        { do: 'field', kind: 'droison', on: 'chosen', name: 'poisoned' },
      ],
    },
  ],
  sweetheart: [
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      choose: [storyteller()],
      effects: [droison('chosen')],
    },
  ],
  minstrel: [
    {
      id: 'music',
      when: { kind: 'trigger', on: { event: 'dies', whom: { is: { type: 'minion' } }, cause: 'execution' } },
      effects: [
        {
          do: 'field',
          kind: 'droison',
          on: { each: { all: [NOT_SELF, PLAYS] } },
          together: true,
          until: dusk(2),
        },
      ],
    },
  ],
  goon: [
    {
      id: 'chosen',
      when: { kind: 'trigger', on: { event: 'chooses', whom: SELF, first: true } },
      effects: [droison('actor', dusk()), { do: 'turn', on: 'holder', to: { of: 'actor' } }],
    },
  ],

  // Removal, grants, gains, beliefs
  preacher: [
    {
      id: 'preach',
      label: 'preaches to',
      when: NIGHT,
      choose: [player()],
      if: { registers: { type: 'minion' }, of: 'chosen' },
      effects: [{ do: 'field', kind: 'noAbility', on: 'chosen' }],
      note: 'A Minion who is chosen learns it.',
    },
  ],
  alchemist: [
    {
      id: 'grant',
      when: CREATION,
      effects: [{ do: 'grant', to: 'holder', ability: { pick: { type: 'minion' } }, binding: 'bound' }],
    },
  ],
  boffin: [
    {
      id: 'grant',
      when: CREATION,
      effects: [
        {
          do: 'grant',
          to: { the: { type: 'demon' } },
          ability: { pick: { alignment: 'good', inPlay: false } },
          binding: 'bound',
          ignoresOwnDroison: true,
          again: true,
        },
      ],
      note: 'The Boffin and the Demon both know which.',
    },
  ],
  cannibal: [
    {
      id: 'eat',
      when: STANDING,
      effects: [{ do: 'grant', to: 'holder', ability: { of: EATEN }, binding: 'bound', again: true }],
    },
    { id: 'poisoned', when: STANDING, if: { is: { alignment: 'evil' }, of: EATEN }, effects: [droison('holder')] },
  ],
  apprentice: [
    {
      id: 'good',
      when: CREATION,
      if: { is: { alignment: 'good' }, of: 'holder' },
      effects: [{ do: 'gain', ability: { pick: { type: 'townsfolk' } }, binding: 'semi' }],
    },
    {
      id: 'evil',
      when: CREATION,
      if: { is: { alignment: 'evil' }, of: 'holder' },
      effects: [{ do: 'gain', ability: { pick: { type: 'minion' } }, binding: 'semi' }],
    },
  ],
  drunk: [{ id: 'believe', when: CREATION, effects: [{ do: 'believe', ability: { pick: { type: 'townsfolk' } } }] }],
  lunatic: [
    {
      id: 'believe',
      when: CREATION,
      effects: [{ do: 'believe', ability: { pick: { type: 'demon' } } }],
      note: 'The Demon knows who the Lunatic is and whom they choose.',
    },
  ],
  marionette: [
    {
      id: 'believe',
      when: CREATION,
      effects: [{ do: 'believe', ability: { pick: { alignment: 'good' } } }],
      note: 'Sits beside the Demon, who knows who they are.',
    },
  ],
  pithag: [
    {
      id: 'change',
      label: 'changes',
      when: LATER,
      choose: [player(), { by: 'holder', of: 'character' }],
      if: { count: { same: ['it', { holding: { chosen: 1 } }] }, max: 0 },
      effects: [{ do: 'change', on: 'chosen', to: { chosen: 1 } }],
      note: 'If a Demon is made, deaths tonight are arbitrary.',
    },
  ],
  professor: [
    {
      id: 'revive',
      label: 'revives',
      when: LATER,
      once: true,
      choose: [player(DEAD, true)],
      if: { registers: { type: 'townsfolk' }, of: 'chosen' },
      effects: [{ do: 'revive', on: 'chosen' }],
    },
  ],
  mezepheles: [
    told('word', CREATION, 'Learns a secret word.'),
    {
      id: 'turn',
      label: 'turns the player who said the word',
      when: NIGHT,
      once: true,
      choose: [storyteller(undefined, true)],
      if: { registers: { alignment: 'good' }, of: 'chosen' },
      effects: [{ do: 'turn', on: 'chosen', to: 'evil' }],
    },
  ],

  // Demons
  imp: [
    attack(),
    {
      id: 'pass',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF, cause: 'own' } },
      choose: [storyteller({ is: { type: 'minion', alive: true } })],
      effects: [{ do: 'change', on: 'chosen', to: { character: 'imp' } }],
    },
  ],
  zombuul: [
    attack({ if: { not: { recorded: { event: 'died', since: 'today' } } } }),
    {
      id: 'escape',
      when: { kind: 'trigger', on: { event: 'killed', whom: SELF } },
      once: true,
      effects: [{ do: 'answer', with: 'seemDead' }],
    },
  ],
  shabaloth: [attack({ times: 2, note: 'A dead player chosen last night might be regurgitated.' })],
  po: [
    attack({
      choose: [player(undefined, true)],
      if: { not: { declined: 'kill' } },
      note: 'May choose no-one.',
    }),
    {
      id: 'three',
      label: 'kills three',
      when: LATER,
      if: { declined: 'kill' },
      choose: [player(), player(), player()],
      effects: [kill({ chosen: 0 }), kill({ chosen: 1 }), kill({ chosen: 2 })],
      note: 'The night after choosing no-one.',
    },
  ],
  vigormortis: [attack({ note: 'A Minion it kills keeps their ability and poisons a Townsfolk neighbour.' })],
  fanggu: [attack({ note: 'The first Outsider this kills becomes an evil Fang Gu, and the Fang Gu dies instead.' })],
  yaggababble: [
    told('phrase', CREATION, 'Learns a secret phrase.'),
    {
      id: 'kill',
      label: 'a player dies for the phrase',
      when: { kind: 'may', nights: 'later' },
      choose: [storyteller()],
      effects: [kill()],
    },
  ],
  lleech: [
    attack(),
    {
      id: 'host',
      label: 'chooses a host',
      when: CREATION,
      choose: [player()],
      effects: [{ do: 'field', kind: 'droison', on: 'chosen', name: 'host' }],
    },
    {
      id: 'safe',
      when: STANDING,
      if: { is: { alive: true }, of: { marked: 'host' } },
      effects: [{ do: 'field', kind: 'protected', on: 'holder' }],
    },
    {
      id: 'dies',
      // "You die if and only if you have no host or your host is dead" (R68). No host: the choice was
      // made and nothing came of it (the Lleech was not working as it was made). One still owed is neither.
      when: {
        kind: 'rest',
        while: {
          all: [
            { recorded: { event: 'chose', part: 'host', since: 'ever' } },
            {
              any: [
                { count: { same: ['it', { marked: 'host' }] }, max: 0 },
                { is: { alive: false }, of: { marked: 'host' } },
              ],
            },
          ],
        },
      },
      effects: [kill('holder')],
    },
  ],

  // Kills, and what answers them
  assassin: [
    {
      id: 'kill',
      label: 'kills',
      when: LATER,
      once: true,
      choose: [player(undefined, true)],
      effects: [{ do: 'kill', on: 'chosen', overrides: true }],
    },
  ],
  slayer: [
    {
      id: 'shoot',
      label: 'shoots',
      when: { kind: 'day' },
      once: true,
      choose: [player()],
      if: { registers: { type: 'demon' }, of: 'chosen' },
      effects: [kill()],
    },
  ],
  gambler: [
    {
      id: 'guess',
      label: 'guesses',
      when: LATER,
      choose: [player(), { by: 'holder', of: 'character' }],
      if: { not: { same: ['chosen', { holding: { chosen: 1 } }] } },
      effects: [kill('holder')],
    },
  ],
  witch: [
    {
      id: 'curse',
      label: 'curses',
      when: NIGHT,
      choose: [player()],
      effects: [{ do: 'field', kind: 'mark', name: 'cursed', on: 'chosen', until: dusk() }],
    },
    {
      id: 'kill',
      when: { kind: 'trigger', on: { event: 'nominates', by: { same: ['it', { marked: 'cursed' }] } } },
      effects: [kill('actor')],
    },
    { id: 'three', when: { kind: 'rest', while: { count: ALIVE, min: 3, max: 3 } }, effects: [{ do: 'lose' }] },
  ],
  golem: [
    {
      id: 'punch',
      when: { kind: 'trigger', on: { event: 'nominates', by: SELF } },
      once: true,
      if: { not: { registers: { type: 'demon' }, of: 'subject' } },
      effects: [kill('subject')],
    },
  ],
  acrobat: [
    {
      id: 'watch',
      label: 'chooses',
      when: LATER,
      choose: [player()],
      effects: [{ do: 'field', kind: 'mark', name: 'watched', on: 'chosen', until: dawn() }],
    },
    { id: 'falls', when: { kind: 'rest', while: { droisoned: { marked: 'watched' } } }, effects: [kill('holder')] },
  ],
  // Compound: the reminder is its shadow's (DELEGATES), so a Grandmother poisoned at her place is told
  // anything and the reminder is still on her grandchild.
  grandmother: [
    told('learn', CREATION, 'Learns the grandchild and their character.'),
    {
      id: 'grief',
      when: { kind: 'trigger', on: { event: 'dies', whom: { same: ['it', { marked: 'grandchild' }] }, cause: DEMON } },
      effects: [kill('holder')],
    },
  ],
  moonchild: [
    {
      id: 'choose',
      label: 'publicly chooses',
      when: { kind: 'trigger', on: { event: 'learnsDead' } },
      choose: [player(ALIVE)],
    },
    {
      id: 'kill',
      when: NIGHT,
      if: {
        recorded: { event: 'chose', part: 'choose', whom: { registers: { alignment: 'good' } }, since: 'today' },
      },
      effects: [kill({ picked: 'choose' })],
    },
  ],
  fool: [
    {
      id: 'escape',
      when: { kind: 'trigger', on: { event: 'killed', whom: SELF } },
      once: true,
      effects: [{ do: 'answer', with: 'nothing' }],
    },
  ],
  mayor: [
    {
      id: 'bounce',
      when: { kind: 'trigger', on: { event: 'killed', whom: SELF } },
      if: { phase: 'night' },
      choose: [storyteller(NOT_SELF, true)],
      effects: [{ do: 'answer', with: { kill: 'chosen' } }],
    },
    {
      id: 'win',
      when: { kind: 'day' },
      note: "With three players alive and no execution today, the holder's team wins.",
    },
  ],
  soldier: [
    { id: 'safe', when: STANDING, effects: [{ do: 'field', kind: 'protected', on: 'holder', against: [DEMON] }] },
  ],
  monk: [
    {
      id: 'protect',
      label: 'protects',
      when: LATER,
      choose: [player(NOT_SELF)],
      effects: [{ do: 'field', kind: 'protected', on: 'chosen', against: [DEMON], until: dawn() }],
    },
  ],
  tealady: [
    {
      id: 'tea',
      when: STANDING,
      if: {
        count: {
          all: [{ same: ['it', { neighbours: { of: 'holder', where: ALIVE } }] }, { registers: { alignment: 'good' } }],
        },
        min: 2,
      },
      effects: [{ do: 'field', kind: 'protected', on: { neighbours: { of: 'holder', where: ALIVE } } }],
    },
  ],
  devilsadvocate: [
    {
      id: 'protect',
      label: 'protects',
      when: NIGHT,
      choose: [player({ all: [ALIVE, { not: { same: ['it', { picked: 'protect' }] } }] })],
      effects: [{ do: 'field', kind: 'protected', on: 'chosen', against: ['execution'], until: dusk() }],
    },
  ],
  pacifist: [
    {
      id: 'mercy',
      when: STANDING,
      effects: [
        {
          do: 'field',
          kind: 'mayPrevent',
          on: { each: { registers: { alignment: 'good' } } },
          against: ['execution'],
        },
      ],
    },
  ],
  princess: [
    {
      id: 'peace',
      when: LATER,
      if: { all: [{ days: 1 }, { recorded: { event: 'executed', by: SELF, whom: NOT_SELF, since: 'today' } }] },
      effects: [
        { do: 'field', kind: 'protected', on: { each: { any: [ALIVE, DEAD] } }, against: [DEMON], until: dawn() },
      ],
    },
  ],
  scarletwoman: [
    {
      id: 'catch',
      when: { kind: 'trigger', on: { event: 'dies', whom: { all: [NOT_SELF, { registers: { type: 'demon' } }] } } },
      if: { count: { all: [ALIVE, PLAYS] }, min: 5 },
      effects: [
        { do: 'change', on: 'holder', to: { of: 'subject' } },
        { do: 'note', text: 'Told which Demon they now are.' },
      ],
    },
  ],

  // The day
  virgin: [
    {
      id: 'nominated',
      when: { kind: 'trigger', on: { event: 'nominates', whom: SELF } },
      once: true,
      if: { registers: { type: 'townsfolk' }, of: 'actor' },
      effects: [{ do: 'execute', on: 'actor', as: 'day' }],
    },
  ],
  mutant: [
    {
      id: 'mad',
      label: 'is executed for breaking madness',
      when: { kind: 'may', while: { mad: 'holder', about: { type: 'outsider' } } },
      effects: [
        {
          do: 'either',
          options: [[{ do: 'execute', on: 'holder', as: 'day' }], [{ do: 'execute', on: 'holder', as: 'further' }]],
        },
      ],
    },
  ],
  cerenovus: [
    {
      id: 'madden',
      label: 'maddens',
      when: NIGHT,
      choose: [player(), { by: 'holder', of: 'character', from: { alignment: 'good' } }],
      effects: [{ do: 'field', kind: 'mark', name: 'mad', on: 'chosen', until: dawn(2) }],
      note: 'The player is told which character to be mad about being.',
    },
    {
      id: 'execute',
      label: 'is executed for breaking madness',
      when: { kind: 'may', while: { not: { mad: { marked: 'mad' } } } },
      effects: [
        {
          do: 'either',
          options: [
            [{ do: 'execute', on: { marked: 'mad' }, as: 'day' }],
            [{ do: 'execute', on: { marked: 'mad' }, as: 'further' }],
          ],
        },
      ],
    },
  ],
  butcher: [{ id: 'again', when: STANDING, effects: [{ do: 'nominateAgain' }] }],
  bureaucrat: [
    {
      id: 'vote',
      label: 'gives three votes to',
      when: NIGHT,
      choose: [player(NOT_SELF)],
      effects: [{ do: 'field', kind: 'voteWeight', on: 'chosen', weight: 3, until: dusk() }],
    },
  ],
  thief: [
    {
      id: 'vote',
      label: 'turns the vote of',
      when: NIGHT,
      choose: [player(NOT_SELF)],
      effects: [{ do: 'field', kind: 'voteWeight', on: 'chosen', weight: -1, until: dusk() }],
    },
  ],

  // Winning, and how players appear
  klutz: [
    {
      id: 'choose',
      label: 'publicly chooses',
      when: { kind: 'trigger', on: { event: 'learnsDead' } },
      choose: [player(ALIVE)],
      if: { registers: { alignment: 'evil' }, of: 'chosen' },
      effects: [{ do: 'win', side: { against: 'holder' } }],
    },
  ],
  saint: [
    {
      id: 'executed',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF, cause: 'execution' } },
      effects: [{ do: 'win', side: { against: 'holder' } }],
    },
  ],
  heretic: [{ id: 'heresy', when: STANDING, effects: [{ do: 'swapWin' }] }],
  spy: [
    {
      id: 'appears',
      when: STANDING,
      effects: [
        {
          do: 'field',
          kind: 'mayRegister',
          on: 'holder',
          as: [{ alignment: 'good' }, { type: 'townsfolk' }, { type: 'outsider' }],
        },
      ],
      note: 'Sees the Grimoire each night.',
    },
  ],
  recluse: [
    {
      id: 'appears',
      when: STANDING,
      effects: [
        {
          do: 'field',
          kind: 'mayRegister',
          on: 'holder',
          as: [{ alignment: 'evil' }, { type: 'minion' }, { type: 'demon' }],
        },
      ],
    },
  ],

  // What is only told, or is outside the vocabulary
  washerwoman: [told('learn', CREATION, 'Learns that one of two players is a particular Townsfolk.')],
  investigator: [told('learn', CREATION, 'Learns that one of two players is a particular Minion.')],
  chef: [told('learn', CREATION, 'Learns how many pairs of evil players there are.')],
  // Compound: its shadow (DELEGATES) marks the Townsfolk and notes the character the Pixie was told.
  pixie: [
    told('learn', CREATION, 'Learns an in-play Townsfolk: the character its shadow notes.'),
    {
      id: 'gain',
      once: true,
      when: { kind: 'trigger', on: { event: 'dies', whom: { same: ['it', { marked: 'mad' }] } } },
      effects: [
        {
          do: 'either',
          options: [
            [
              { do: 'note', text: 'The Pixie was mad about being the character they were told' },
              { do: 'gain', ability: { noted: 'told' }, binding: 'semi' },
            ],
            [{ do: 'note', text: 'The Pixie was not mad about being the character they were told' }],
          ],
        },
      ],
    },
  ],
  empath: [told('learn', NIGHT, 'Learns how many of the two alive neighbours are evil.')],
  dreamer: [told('learn', NIGHT, 'Chooses a player and learns a good and an evil character, one of them right.')],
  undertaker: [told('learn', LATER, 'Learns which character died by execution today.')],
  towncrier: [told('learn', LATER, 'Learns whether a Minion nominated today.')],
  flowergirl: [told('learn', LATER, 'Learns whether a Demon voted today.')],
  choirboy: [told('learn', LATER, 'If the Demon killed the King tonight, learns who the Demon is.')],
  // Compound: its shadow (DELEGATES) marks the player the Bounty Hunter was told is evil.
  bountyhunter: [
    told('learn', CREATION, 'Learns an evil player: the one its shadow marks.'),
    told('again', LATER, 'If the known player has died, learns another evil player: the one its shadow marks.'),
  ],
  sage: [
    told(
      'learn',
      { kind: 'trigger', on: { event: 'dies', whom: SELF, cause: DEMON } },
      'Learns that the Demon is one of two players.',
    ),
  ],
  ravenkeeper: [
    told(
      'learn',
      { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      'If it is night, chooses a player and learns their character.',
    ),
  ],
  poppygrower: [
    told('hidden', STANDING, 'Minions and Demons do not learn who each other are.'),
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      effects: [{ do: 'note', text: 'Minions and Demons learn who each other are.' }],
    },
  ],
  barber: [
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      // The Demon may choose two players, not another Demon, who swap characters: in the tick of the
      // death (R78), so the choice comes with the step that kills the Barber.
      choose: [storyteller(undefined, true), storyteller()],
      effects: [
        { do: 'change', on: 'chosen', to: { of: { chosen: 1 } } },
        { do: 'change', on: { chosen: 1 }, to: { of: 'chosen' } },
      ],
    },
  ],
  hatter: [
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      effects: [{ do: 'note', text: 'Each Minion and Demon may choose a character of their own type to become.' }],
    },
  ],
  baron: [told('setup', CREATION, 'Two more Outsiders are in play.')],
  // Compound: its shadow (DELEGATES) marks the Red Herring.
  fortuneteller: [
    told(
      'learn',
      NIGHT,
      'Chooses 2 players and learns whether either is a Demon. The player its shadow marks is one to it.',
    ),
  ],
  // Compound: its shadow marks the Faux Paw, who registers as evil while this works.
  lycanthrope: [
    {
      id: 'kill',
      label: 'attacks',
      when: LATER,
      choose: [player(ALIVE)],
      if: {
        all: [{ not: { same: ['chosen', { marked: 'fauxpaw' }] } }, { registers: { alignment: 'good' }, of: 'chosen' }],
      },
      effects: [kill()],
    },
    {
      id: 'peace',
      when: { kind: 'trigger', on: { event: 'dies', whom: ANYONE, cause: 'own' } },
      effects: [{ do: 'field', kind: 'protected', on: { each: ANYONE }, against: [DEMON], until: dawn() }],
    },
    {
      id: 'appears',
      when: STANDING,
      effects: [{ do: 'field', kind: 'mayRegister', on: { marked: 'fauxpaw' }, as: [{ alignment: 'evil' }] }],
    },
  ],
  // Compound: its shadow marks the player who is drunk. The drunkenness is the ability's own.
  puzzlemaster: [
    { id: 'drunk', when: STANDING, effects: [droison({ marked: 'puzzle' })] },
    {
      id: 'guess',
      label: 'guesses the drunk',
      when: { kind: 'day' },
      once: true,
      choose: [player()],
      note: 'While alive. Told a player: the Demon if the guess is the player its shadow marks, and not the Demon if it is anyone else.',
    },
  ],
  // Compound: its shadow marks the twin, and marks another if the two come to be on one side.
  eviltwin: [
    told('learn', CREATION, 'The twins learn each other: the Evil Twin, and the player its shadow marks.'),
    {
      id: 'executed',
      when: {
        kind: 'trigger',
        on: {
          event: 'dies',
          cause: 'execution',
          whom: { all: [{ any: [SELF, { same: ['it', TWIN] }] }, GOOD] },
        },
      },
      effects: [{ do: 'win', side: 'evil' }],
    },
    {
      id: 'held',
      when: STANDING,
      if: {
        all: [
          { is: { alive: true }, of: 'holder' },
          { is: { alive: true }, of: TWIN },
        ],
      },
      effects: [{ do: 'holdWin', side: 'good' }],
    },
  ],
  // Compound: its shadow marks the player all are told is of the Gnome's alignment.
  gnome: [
    told('learn', CREATION, "All players learn a player of the Gnome's alignment: the one its shadow marks."),
    {
      id: 'defend',
      label: 'kills the nominator',
      when: { kind: 'trigger', on: { event: 'nominates', whom: { same: ['it', { marked: 'amigo' }] } } },
      effects: [
        { do: 'either', options: [[kill('actor')], [{ do: 'note', text: 'The Gnome lets the nomination stand' }]] },
      ],
    },
  ],

  // The rest of the script's characters. What one is told is a note, as above; so is a setup change,
  // and whatever turns on the day's own rules (who may vote or nominate, exile, the Storyteller
  // breaking the rules). What is in the vocabulary is run.

  // Townsfolk
  steward: [told('learn', CREATION, 'Learns 1 good player.')],
  knight: [told('learn', CREATION, 'Learns 2 players that are not the Demon.')],
  noble: [told('learn', CREATION, 'Learns 3 players, 1 and only 1 of which is evil.')],
  clockmaker: [told('learn', CREATION, 'Learns how many steps the Demon is from its nearest Minion.')],
  librarian: [
    told('learn', CREATION, 'Learns that one of two players is a particular Outsider, or that none is in play.'),
  ],
  shugenja: [told('learn', CREATION, 'Learns whether the closest evil player is clockwise or anticlockwise.')],
  highpriestess: [told('learn', NIGHT, 'Learns which player the Storyteller believes they should talk to most.')],
  balloonist: [
    told('learn', NIGHT, 'Learns a player of a different character type than last night. Setup: +0 or +1 Outsider.'),
  ],
  general: [told('learn', NIGHT, 'Learns which alignment the Storyteller believes is winning: good, evil or neither.')],
  chambermaid: [
    {
      id: 'learn',
      label: 'chooses',
      when: NIGHT,
      choose: [player({ all: [ALIVE, NOT_SELF] }), player({ all: [ALIVE, NOT_SELF] })],
      note: 'Learns how many of the two woke tonight due to their ability.',
    },
  ],
  villageidiot: [
    {
      id: 'learn',
      label: 'chooses',
      when: NIGHT,
      choose: [player()],
      note: 'Learns their alignment. Setup: +0 to +2 Village Idiots, one of the extras drunk.',
    },
  ],
  snakecharmer: [
    {
      id: 'charm',
      label: 'charms',
      when: NIGHT,
      choose: [player(ALIVE)],
      if: { is: { type: 'demon' }, of: 'chosen' },
      // The two swap characters and alignments; the poison on the new Snake Charmer is nobody's.
      effects: [
        { do: 'change', on: 'holder', to: { of: 'chosen' } },
        { do: 'change', on: 'chosen', to: { character: 'snakecharmer' } },
        { do: 'turn', on: 'holder', to: { of: 'chosen' } },
        { do: 'turn', on: 'chosen', to: { of: 'holder' } },
        { do: 'field', kind: 'droison', on: 'chosen', unsourced: true },
      ],
    },
  ],
  mathematician: [
    told(
      'learn',
      NIGHT,
      "Learns how many players' abilities worked abnormally since dawn due to another character's ability.",
    ),
  ],
  king: [
    told(
      'learn',
      NIGHT,
      'If the dead equal or outnumber the living, learns 1 alive character. The Demon knows who the King is.',
    ),
  ],
  cultleader: [
    {
      id: 'follow',
      label: 'takes the alignment of',
      when: NIGHT,
      choose: [storyteller({ same: ['it', { neighbours: { of: 'holder', where: ALIVE } }] })],
      effects: [{ do: 'turn', on: 'holder', to: { of: 'chosen' } }],
    },
    {
      id: 'cult',
      label: 'all good players join the cult',
      when: { kind: 'may' },
      effects: [{ do: 'win', side: { of: 'holder' } }],
    },
  ],
  oracle: [told('learn', LATER, 'Learns how many dead players are evil.')],
  exorcist: [
    {
      id: 'exorcise',
      label: 'chooses',
      when: LATER,
      choose: [player({ not: { same: ['it', { picked: 'exorcise' }] } })],
      if: { is: { type: 'demon' }, of: 'chosen' },
      effects: [{ do: 'note', text: 'The Demon learns who the Exorcist is, and does not wake tonight.' }],
    },
  ],
  gossip: [
    told('statement', { kind: 'day' }, 'May make a public statement.'),
    {
      id: 'kill',
      label: 'a player dies for a true statement',
      when: { kind: 'may', nights: 'later' },
      choose: [storyteller()],
      effects: [kill()],
    },
  ],
  savant: [
    told('learn', { kind: 'day' }, 'May visit the Storyteller to learn 2 things in private: one true, one false.'),
  ],
  alsaahir: [
    {
      id: 'guess',
      label: 'guesses the Minions and the Demons',
      when: { kind: 'day' },
      effects: [
        { do: 'either', options: [[{ do: 'win', side: 'good' }], [{ do: 'note', text: 'The guess was not right.' }]] },
      ],
    },
  ],
  engineer: [
    {
      id: 'build',
      when: NIGHT,
      once: true,
      note: 'Chooses which Minions or which Demon is in play: those players become them, as the Storyteller assigns.',
    },
  ],
  nightwatchman: [
    {
      id: 'reveal',
      label: 'chooses',
      when: NIGHT,
      once: true,
      choose: [player(undefined, true)],
      note: 'The player chosen learns who the Nightwatchman is.',
    },
  ],
  seamstress: [
    {
      id: 'learn',
      label: 'chooses',
      when: NIGHT,
      once: true,
      choose: [player(NOT_SELF, true), player(NOT_SELF)],
      note: 'Learns whether the two are the same alignment.',
    },
  ],
  huntsman: [
    {
      id: 'rescue',
      label: 'chooses',
      when: NIGHT,
      once: true,
      choose: [player(ALIVE, true)],
      if: { registers: { character: 'damsel' }, of: 'chosen' },
      effects: [{ do: 'change', on: 'chosen', to: { pick: { type: 'townsfolk', inPlay: false } } }],
      note: 'Setup: the Damsel is added if none is in play.',
    },
  ],
  artist: [
    { id: 'ask', when: { kind: 'day' }, once: true, note: 'Privately asks the Storyteller any yes/no question.' },
  ],
  fisherman: [
    { id: 'ask', when: { kind: 'day' }, once: true, note: 'Visits the Storyteller for advice to help their team win.' },
  ],
  juggler: [
    told('guess', { kind: 'day' }, "On their first day, publicly guesses up to 5 players' characters."),
    told('learn', LATER, 'The night after guessing, learns how many guesses were right when made.'),
  ],
  amnesiac: [
    told('guess', { kind: 'day' }, 'Privately guesses what their ability is, and learns how accurate the guess is.'),
  ],
  farmer: [
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      if: { phase: 'night' },
      choose: [storyteller({ all: [ALIVE, NOT_SELF, { registers: { alignment: 'good' } }] })],
      effects: [{ do: 'change', on: 'chosen', to: { character: 'farmer' } }],
    },
  ],
  banshee: [
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF, cause: DEMON } },
      // Her powers have no source: she is a husk from the death on, and they stand all the same.
      effects: [{ do: 'field', kind: 'voteWeight', on: 'holder', weight: 2, unsourced: true }],
      note: 'All players learn the Banshee has died. She may nominate twice a day, and needs no vote token.',
    },
  ],
  magician: [
    told(
      'hidden',
      STANDING,
      'The Demon is shown the Magician among its Minions, and the Minions the Magician with the Demon.',
    ),
  ],
  atheist: [
    told('rules', STANDING, 'The Storyteller can break the game rules. Setup: no evil characters.'),
    {
      id: 'held',
      when: STANDING,
      effects: [
        { do: 'holdWin', side: 'good' },
        { do: 'holdWin', side: 'evil' },
      ],
    },
    {
      id: 'executed',
      label: 'the Storyteller is executed',
      when: { kind: 'may' },
      effects: [{ do: 'win', side: 'good' }],
    },
  ],

  // Outsiders
  hermit: [told('abilities', STANDING, 'Has every other Outsider ability on the script. Setup: -0 or -1 Outsider.')],
  butler: [
    {
      id: 'master',
      label: 'chooses a master',
      when: NIGHT,
      choose: [player(NOT_SELF)],
      effects: [{ do: 'field', kind: 'mark', name: 'master', on: 'chosen', until: dusk() }],
      note: 'Tomorrow, may vote only if the master is voting too.',
    },
  ],
  ogre: [
    {
      id: 'follow',
      label: 'takes the alignment of',
      when: { kind: 'night', nights: 'first' },
      once: true,
      choose: [player(NOT_SELF)],
      effects: [{ do: 'turn', on: 'holder', to: { of: 'chosen' } }],
      note: 'Is not told which alignment that is.',
    },
  ],
  tinker: [{ id: 'die', label: 'dies', when: { kind: 'may' }, effects: [kill('holder')] }],
  plaguedoctor: [
    {
      id: 'death',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
      // The Storyteller holds it, who is no player (R62, A14), and it is not bound to this ability (R63).
      // The second choice is whoever a jinx gives it to in the Storyteller's place.
      choose: [{ by: 'storyteller', of: 'character', from: { type: 'minion' } }, storyteller(undefined, true)],
      effects: [{ do: 'gain', by: 'storyteller', ability: 'chosen', binding: 'unbound' }],
    },
  ],
  politician: [
    told('judged', STANDING, 'If most responsible for their team losing, changes alignment and wins, even if dead.'),
  ],
  zealot: [told('votes', STANDING, 'With 5 or more players alive, must vote for every nomination.')],
  damsel: [
    told('known', CREATION, 'Each Minion learns that a Damsel is in play.'),
    {
      id: 'guessed',
      label: 'a Minion makes the one guess',
      when: { kind: 'may' },
      once: true,
      effects: [
        {
          do: 'either',
          options: [
            [{ do: 'win', side: { against: 'holder' } }],
            [{ do: 'note', text: 'The guess was of another player: it is used up.' }],
          ],
        },
      ],
    },
  ],
  snitch: [told('bluffs', CREATION, 'Each Minion learns 3 characters that are not in play.')],

  // Minions
  godfather: [
    told('learn', CREATION, 'Learns which Outsiders are in play. Setup: -1 or +1 Outsider.'),
    {
      id: 'kill',
      label: 'kills',
      when: LATER,
      if: { recorded: { event: 'died', whom: { is: { type: 'outsider' } }, since: 'today' } },
      choose: [player()],
      effects: [kill()],
    },
  ],
  harpy: [
    {
      id: 'madden',
      label: 'maddens',
      when: NIGHT,
      choose: [player(), player()],
      effects: [
        { do: 'endFields', name: 'mad' },
        { do: 'endFields', name: 'accused' },
        { do: 'field', kind: 'mark', name: 'mad', on: 'chosen' },
        { do: 'field', kind: 'mark', name: 'accused', on: { chosen: 1 } },
      ],
      note: 'The first player is told to be mad that the second is evil.',
    },
    {
      id: 'punish',
      label: 'a death for breaking madness',
      when: { kind: 'may', while: { not: { mad: { marked: 'mad' } } } },
      effects: [
        {
          do: 'either',
          options: [
            [kill({ marked: 'mad' })],
            [kill({ marked: 'accused' })],
            [kill({ marked: 'mad' }), kill({ marked: 'accused' })],
          ],
        },
      ],
    },
  ],
  fearmonger: [
    {
      id: 'fear',
      label: 'chooses',
      when: NIGHT,
      choose: [player()],
      effects: [
        { do: 'endFields', name: 'feared' },
        { do: 'field', kind: 'mark', name: 'feared', on: 'chosen' },
      ],
      note: 'All players learn when a new player is chosen.',
    },
    {
      // One nomination of a player a day: the one that executed them is the Fearmonger's if they made one.
      id: 'executed',
      when: {
        kind: 'trigger',
        on: { event: 'dies', cause: 'execution', whom: { same: ['it', { marked: 'feared' }] } },
      },
      if: {
        recorded: { event: 'nominated', by: SELF, whom: { same: ['it', { marked: 'feared' }] }, since: 'today' },
      },
      effects: [{ do: 'win', side: { against: 'subject' } }],
    },
  ],
  psychopath: [
    { id: 'kill', label: 'kills', when: { kind: 'day' }, choose: [player()], effects: [kill()] },
    {
      // Roshambo with the nominator: the Storyteller says whether the Psychopath is spared.
      id: 'roshambo',
      when: STANDING,
      effects: [{ do: 'field', kind: 'mayPrevent', on: 'holder', against: ['execution'] }],
    },
  ],
  wizard: [
    {
      id: 'wish',
      label: 'makes a wish',
      when: { kind: 'may' },
      once: true,
      note: 'If the Storyteller grants it, it might have a price and leave a clue.',
    },
  ],
  xaan: [
    {
      id: 'night',
      label: 'night X: poisons the Townsfolk',
      when: { kind: 'may', while: { phase: 'night' } },
      once: true,
      effects: [droison({ each: { is: { type: 'townsfolk' } } }, dusk())],
      note: 'X is the number of Outsiders in play at setup. Setup: X Outsiders.',
    },
  ],
  wraith: [told('awake', STANDING, 'May open their eyes at night, and wakes when other evil players do.')],
  summoner: [
    told('bluffs', CREATION, 'Learns 3 not-in-play good characters. Setup: no Demon.'),
    {
      id: 'summon',
      label: 'summons',
      when: LATER,
      if: { days: 2 },
      choose: [player(), { by: 'holder', of: 'character', from: { type: 'demon' } }],
      effects: [
        { do: 'change', on: 'chosen', to: { chosen: 1 } },
        { do: 'turn', on: 'chosen', to: 'evil' },
      ],
      note: 'On the 3rd night only.',
    },
  ],
  goblin: [
    {
      id: 'claim',
      label: 'claims to be the Goblin when nominated',
      when: { kind: 'day' },
      effects: [{ do: 'field', kind: 'mark', name: 'claimed', on: 'holder', until: dusk() }],
    },
    {
      id: 'executed',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF, cause: 'execution' } },
      if: { count: { same: ['it', { marked: 'claimed' }] }, min: 1 },
      effects: [{ do: 'win', side: { of: 'holder' } }],
    },
  ],
  boomdandy: [
    {
      id: 'executed',
      when: { kind: 'trigger', on: { event: 'dies', whom: SELF, cause: 'execution' } },
      effects: [
        {
          do: 'note',
          text: 'The Storyteller kills players until 3 are alive. Then, after a countdown, the player most pointed at dies.',
        },
      ],
    },
  ],
  mastermind: [
    told(
      'extra',
      STANDING,
      'If the Demon dies by execution, ending the game, one more day is played: a player executed then loses for their team, and with nobody executed good wins.',
    ),
  ],
  vizier: [
    told('known', CREATION, 'All players learn who the Vizier is.'),
    { id: 'safe', when: STANDING, if: { phase: 'day' }, effects: [{ do: 'field', kind: 'protected', on: 'holder' }] },
    {
      id: 'execute',
      label: 'executes the nominee',
      when: { kind: 'day' },
      if: { recorded: { event: 'voted', by: GOOD, since: 'today' } },
      effects: [{ do: 'execute', on: { last: { event: 'nominated', since: 'today' } }, as: 'day' }],
      note: 'Only straight after a vote in which a good player voted.',
    },
  ],
  organgrinder: [
    {
      id: 'drink',
      label: 'chooses whether to be drunk',
      when: NIGHT,
      effects: [
        {
          do: 'either',
          options: [[droison('holder', dusk())], [{ do: 'note', text: 'The Organ Grinder stays sober.' }]],
        },
      ],
      note: 'All players vote with their eyes closed, and the tally is secret.',
    },
  ],

  // Demons. Lil' Monsta is nobody's character, so it has no parts.
  ojo: [
    {
      id: 'kill',
      label: 'kills',
      when: LATER,
      choose: [
        { by: 'holder', of: 'character' },
        // A player of that character, or anyone at all if nobody is it.
        storyteller({
          any: [{ same: ['it', { holding: 'chosen' }] }, { count: { same: ['it', { holding: 'chosen' }] }, max: 0 }],
        }),
      ],
      effects: [kill({ chosen: 1 })],
    },
  ],
  kazali: [
    attack({ note: 'Setup: no Minions in the bag; -? to +? Outsiders.' }),
    {
      id: 'minion',
      label: 'makes a Minion of',
      when: { kind: 'may', while: { all: [{ phase: 'night' }, { days: 0 }] } },
      choose: [storyteller(NOT_SELF), { by: 'storyteller', of: 'character', from: { type: 'minion' } }],
      effects: [
        { do: 'change', on: 'chosen', to: { chosen: 1 } },
        { do: 'turn', on: 'chosen', to: 'evil' },
      ],
      note: 'The Kazali chooses, on the first night, until the usual number of Minions is made.',
    },
  ],
  vortox: [
    attack({ note: 'Townsfolk abilities yield false information.' }),
    {
      // Read as the night after a day begins: a day there has been, and nobody was executed in it.
      id: 'noexecution',
      when: {
        kind: 'rest',
        while: {
          all: [{ phase: 'night' }, { not: { days: 0 } }, { not: { recorded: { event: 'executed', since: 'today' } } }],
        },
      },
      effects: [{ do: 'win', side: 'evil' }],
    },
  ],
  legion: [
    {
      id: 'kill',
      label: 'a player dies',
      when: { kind: 'may', nights: 'later' },
      choose: [storyteller()],
      effects: [kill()],
      note: 'Each night but the first, once for all of Legion. Setup: most players are Legion.',
    },
    {
      id: 'appears',
      when: STANDING,
      effects: [{ do: 'field', kind: 'mayRegister', on: 'holder', as: [{ type: 'minion' }] }],
      note: 'A vote in which only evil players voted counts as nothing.',
    },
  ],
  lordoftyphon: [
    attack({
      note: 'Setup: evil characters sit in a line with the Lord of Typhon in the middle; +1 Minion; -? to +? Outsiders.',
    }),
  ],
  alhadikhia: [
    {
      id: 'choose',
      label: 'chooses three',
      when: LATER,
      choose: [player(undefined, true), player(), player()],
      effects: [{ do: 'either', options: LIVE_OR_DIE }],
      note: 'All players learn who is chosen. Each silently chooses to live or die; if all live, all die.',
    },
  ],
  riot: [
    told(
      'riot',
      STANDING,
      'On day 3, Minions become Riot, and a nominee dies but nominates an alive player at once. This must happen.',
    ),
  ],
  leviathan: [
    told('known', CREATION, 'All players learn that the Leviathan is in play.'),
    {
      id: 'day5',
      when: { kind: 'rest', while: { all: [{ days: 5 }, { phase: 'night' }] } },
      effects: [{ do: 'win', side: 'evil' }],
    },
    {
      id: 'second',
      label: 'a second good player is executed',
      when: { kind: 'may' },
      effects: [{ do: 'win', side: 'evil' }],
    },
  ],

  // Travellers
  barista: [
    told(
      'serve',
      NIGHT,
      'The Storyteller chooses a player, who until dusk is either sober, healthy and told the truth, or has an ability that works twice. They learn which.',
    ),
  ],
  harlot: [
    {
      id: 'ask',
      label: 'chooses',
      when: LATER,
      choose: [player(ALIVE)],
      effects: [
        { do: 'either', options: [[{ do: 'note', text: 'Nobody dies of it.' }], [kill('holder'), kill('chosen')]] },
      ],
      note: 'If the player agrees, the Harlot learns their character, and both might die.',
    },
  ],
  cacklejack: [
    {
      id: 'spare',
      label: 'chooses',
      when: { kind: 'day' },
      choose: [player()],
      effects: [{ do: 'field', kind: 'mark', name: 'notme', on: 'chosen', until: dawn() }],
    },
    {
      id: 'change',
      label: 'a different player changes character',
      when: LATER,
      choose: [storyteller({ not: { same: ['it', { marked: 'notme' }] } }), { by: 'storyteller', of: 'character' }],
      effects: [{ do: 'change', on: 'chosen', to: { chosen: 1 } }],
    },
  ],
  gunslinger: [
    {
      id: 'shoot',
      label: 'shoots',
      when: { kind: 'day' },
      choose: [player()],
      effects: [kill()],
      note: 'Only a player who voted in the first vote tallied today, and straight after it.',
    },
  ],
  matron: [
    told(
      'seats',
      { kind: 'day' },
      'May choose up to 3 pairs of players to swap seats. Nobody leaves their seat to talk in private.',
    ),
  ],
  gangster: [
    {
      id: 'kill',
      label: 'kills a neighbour',
      when: { kind: 'day' },
      choose: [player({ same: ['it', { neighbours: { of: 'holder', where: ALIVE } }] })],
      effects: [kill()],
      note: 'Once a day, and only if the other alive neighbour agrees.',
    },
  ],
  bonecollector: [
    {
      id: 'collect',
      label: 'chooses',
      when: LATER,
      once: true,
      choose: [player(DEAD, true)],
      note: 'The dead player regains their ability until dusk.',
    },
  ],
  judge: [
    {
      id: 'judge',
      label: 'forces the execution to pass or fail',
      when: { kind: 'day' },
      once: true,
      if: { recorded: { event: 'nominated', by: NOT_SELF, since: 'today' } },
      effects: [
        {
          do: 'either',
          options: [
            [{ do: 'execute', on: { last: { event: 'nominated', since: 'today' } }, as: 'day' }],
            [{ do: 'note', text: 'The execution fails: the nominee has no votes.' }],
          ],
        },
      ],
    },
  ],
  beggar: [
    told(
      'tokens',
      STANDING,
      'Must use a vote token to vote. A dead player may give theirs, and the Beggar learns their alignment. Sober and healthy.',
    ),
  ],
  deviant: [told('funny', STANDING, 'If funny today, cannot die by exile.')],
  scapegoat: [
    told(
      'instead',
      STANDING,
      "If a player of the Scapegoat's alignment is executed, the Scapegoat might be executed instead.",
    ),
  ],
  bishop: [
    told(
      'nominates',
      STANDING,
      'Only the Storyteller can nominate. At least 1 opposing player must be nominated each day.',
    ),
  ],
  voudon: [
    told(
      'votes',
      STANDING,
      "Only the Voudon and the dead can vote; they need no vote token, and a majority isn't required.",
    ),
  ],

  // Fabled and Loric: the Storyteller's to hold (A14), so never dead and never droisoned. What is only
  // a way of running the table is a note.
  angel: [
    {
      id: 'punish',
      label: 'something bad happens to',
      when: { kind: 'may' },
      choose: [storyteller()],
      effects: [{ do: 'either', options: [[kill()], [{ do: 'note', text: 'Something else bad happens to them.' }]] }],
      note: 'To whoever is most responsible for the death of a new player.',
    },
  ],
  hellslibrarian: [
    {
      id: 'punish',
      label: 'something bad happens to',
      when: { kind: 'may' },
      choose: [storyteller()],
      effects: [{ do: 'either', options: [[kill()], [{ do: 'note', text: 'Something else bad happens to them.' }]] }],
      note: 'To whoever talks when the Storyteller has asked for silence.',
    },
  ],
  buddhist: [told('silence', CREATION, 'For the first 2 minutes of each day, veteran players may not talk.')],
  deusexfiasco: [
    told('mistake', CREATION, 'Once per game the Storyteller makes a mistake, corrects it and admits to it.'),
  ],
  djinn: [told('rule', CREATION, 'The jinxes of the script are in force with or without it (J1).')],
  doomsayer: [
    {
      id: 'doom',
      label: 'calls for a death',
      when: { kind: 'may', while: { phase: 'day' } },
      choose: [
        storyteller({ all: [ALIVE, { not: { same: ['it', { marked: 'called' }] } }] }),
        // A player of the caller's own alignment, which the caller is.
        {
          ...storyteller({
            all: [
              ALIVE,
              {
                any: [
                  { all: [{ is: { alignment: 'good' }, of: { chosen: 0 } }, { is: { alignment: 'good' } }] },
                  { all: [{ is: { alignment: 'evil' }, of: { chosen: 0 } }, { is: { alignment: 'evil' } }] },
                ],
              },
            ],
          }),
          again: true,
        },
      ],
      if: { count: ALIVE, min: 4 },
      effects: [{ do: 'field', kind: 'mark', name: 'called', on: 'chosen' }, kill({ chosen: 1 })],
      note: 'The first calls for it, once per game; the second is of their alignment and dies.',
    },
  ],
  duchess: [
    told('visit', { kind: 'day' }, 'Three players may choose to visit the Duchess.'),
    told('learn', LATER, 'Each visitor learns how many visitors are evil; one of them is told wrongly.'),
  ],
  ferryman: [
    {
      id: 'ferry',
      label: 'the dead regain their votes',
      when: { kind: 'may', while: { phase: 'day' } },
      once: true,
      effects: [{ do: 'restoreVote', on: { each: DEAD } }],
      note: 'On the final day.',
    },
  ],
  fibbin: [told('lie', { kind: 'may' }, 'Once per game, one good player might get incorrect information.')],
  fiddler: [
    {
      id: 'fiddle',
      label: 'the town chooses between',
      when: { kind: 'may' },
      once: true,
      choose: [storyteller(), storyteller()],
      effects: [
        {
          do: 'either',
          options: [[{ do: 'win', side: { of: 'chosen' } }], [{ do: 'win', side: { of: { chosen: 1 } } }]],
        },
      ],
      note: 'The Demon and the opposing player the Demon chose: all players choose which of the two wins.',
    },
  ],
  revolutionary: [
    {
      id: 'pair',
      label: 'names the pair',
      when: CREATION,
      choose: [storyteller(), storyteller()],
      effects: [
        { do: 'field', kind: 'mark', name: 'pair', on: 'chosen' },
        { do: 'field', kind: 'mark', name: 'pair', on: { chosen: 1 } },
      ],
      note: 'Two neighbours, known to all to be of one alignment.',
    },
    {
      id: 'false',
      label: 'registers falsely',
      when: { kind: 'may' },
      once: true,
      choose: [storyteller({ same: ['it', { marked: 'pair' }] })],
      effects: [
        {
          do: 'field',
          kind: 'mayRegister',
          name: 'false',
          on: 'chosen',
          as: [
            { alignment: 'good' },
            { alignment: 'evil' },
            { type: 'townsfolk' },
            { type: 'outsider' },
            { type: 'minion' },
            { type: 'demon' },
          ],
        },
      ],
    },
    {
      id: 'true',
      label: 'registers truly again',
      when: { kind: 'may' },
      effects: [{ do: 'endFields', name: 'false' }],
      note: 'Once the one false reading has been given.',
    },
  ],
  sentinel: [told('setup', CREATION, 'Setup: there might be 1 extra or 1 fewer Outsider in play.')],
  spiritofivory: [told('limit', CREATION, 'There cannot be more than 1 extra evil player.')],
  toymaker: [
    told('info', CREATION, 'Evil players get normal starting info. The Demon must decline to attack at least once.'),
    {
      id: 'rest',
      label: 'the Demon does not attack',
      when: { kind: 'may', while: { phase: 'night' } },
      effects: [{ do: 'note', text: 'The Demon chooses not to attack tonight.' }],
    },
  ],
  bigwig: [
    {
      id: 'advocate',
      label: 'the nominee chooses',
      when: { kind: 'may', while: { phase: 'day' } },
      choose: [storyteller()],
      effects: [{ do: 'field', kind: 'mark', name: 'advocate', on: 'chosen', until: dusk() }],
      note: 'Until voting only they may speak, and they are mad that the nominee is good.',
    },
    {
      id: 'breach',
      label: 'an advocate was not mad',
      when: { kind: 'may' },
      choose: [storyteller({ same: ['it', { marked: 'advocate' }] })],
      effects: [kill()],
    },
  ],
  bootlegger: [told('rules', CREATION, 'This script has homebrew characters or rules.')],
  gardener: [told('setup', CREATION, "Setup: the Storyteller assigns all players' characters.")],
  godofug: [
    {
      id: 'hat',
      label: 'the Ug hat goes to',
      when: { kind: 'may' },
      choose: [storyteller()],
      effects: [
        { do: 'endFields', name: 'hat' },
        { do: 'field', kind: 'voteWeight', weight: 2, name: 'hat', on: 'chosen' },
      ],
      note: 'Whoever wears it speaks one sound at a time; failing that, it is passed on.',
    },
  ],
  hindu: [
    {
      id: 'reborn',
      label: 'is reincarnated as',
      when: { kind: 'trigger', on: { event: 'dies', whom: ANYONE } },
      if: { count: { same: ['it', { marked: 'reborn' }] }, max: 3 },
      choose: [{ by: 'storyteller', of: 'character', from: { type: 'traveler' } }],
      effects: [
        { do: 'field', kind: 'mark', name: 'reborn', on: 'subject' },
        { do: 'revive', on: 'subject' },
        { do: 'change', on: 'subject', to: 'chosen' },
      ],
    },
  ],
  knaves: [
    told('two', CREATION, 'There are 2 Storytellers: one lies, one tells the truth. Once, at dusk, they might switch.'),
  ],
  pope: [told('setup', CREATION, 'Setup: there are duplicate good characters in play. They might also be bluffs.')],
  stormcatcher: [
    {
      id: 'name',
      label: 'names',
      when: CREATION,
      choose: [{ by: 'storyteller', of: 'character', from: { alignment: 'good' } }],
      effects: [{ do: 'note', text: 'If it is in play, evil players learn which player it is.' }],
    },
    {
      id: 'storm',
      when: STANDING,
      effects: [{ do: 'field', kind: 'protected', on: { holding: { named: 'name' } }, against: [{ ability: {} }] }],
    },
  ],
  tor: [told('blind', CREATION, 'Players do not know their character or alignment. They learn them when they die.')],
  ventriloquist: [
    {
      id: 'spare',
      label: 'might not die if executed',
      when: { kind: 'may', while: { phase: 'day' } },
      choose: [storyteller()],
      effects: [{ do: 'field', kind: 'mayPrevent', on: 'chosen', against: ['execution'], until: dusk() }],
      note: 'A player who was mad as a fresh character during their nomination.',
    },
  ],
  zenomancer: [
    told(
      'goals',
      CREATION,
      'One or more players each have a goal. One who achieves theirs learns a piece of true info.',
    ),
  ],
};

/**
 * The delegates of the compound abilities (theory A13), by character id. A shadow is made only if the
 * ability works when it is made, and then places the ability's reminders at its place on the sheet
 * whether or not the ability is working there. What the holder is told there is the ability's own
 * telling, true only if it works; so a reminder may be right where the telling was wrong, and an
 * ability made while it did not work has no reminder for anything to follow from.
 */
export const DELEGATES: Record<string, Delegate[]> = {
  grandmother: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'grandchild',
          label: 'marks the grandchild',
          when: CREATION,
          choose: [storyteller({ all: [NOT_SELF, { is: { alignment: 'good' } }] })],
          effects: [{ do: 'field', kind: 'mark', name: 'grandchild', on: 'chosen' }],
        },
      ],
    },
  ],
  // The Mad reminder goes on an in-play Townsfolk. The character noted is theirs while the Pixie is
  // sober at their place, and otherwise whatever the Pixie was told, in play or not.
  pixie: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'tokens',
          label: 'marks the Townsfolk',
          when: CREATION,
          choose: [
            storyteller({ all: [NOT_SELF, { is: { type: 'townsfolk' } }] }),
            { by: 'storyteller', of: 'character', from: { type: 'townsfolk' }, optional: true },
          ],
          effects: [
            { do: 'field', kind: 'mark', name: 'mad', on: 'chosen' },
            {
              do: 'field',
              kind: 'mark',
              name: 'told',
              on: 'holder',
              notes: { first: [{ if: { droisoned: 'holder' }, what: 'chosen' }, { of: 'chosen' }] },
            },
          ],
        },
      ],
    },
  ],
  // The Red Herring: a good player, the Fortune Teller allowed, the same for as long as the ability lasts.
  fortuneteller: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'herring',
          label: 'marks the Red Herring',
          when: CREATION,
          choose: [storyteller(GOOD)],
          effects: [{ do: 'field', kind: 'mark', name: 'redherring', on: 'chosen' }],
        },
      ],
    },
  ],
  lycanthrope: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'fauxpaw',
          label: 'marks the Faux Paw',
          when: CREATION,
          choose: [storyteller({ all: [NOT_SELF, GOOD] })],
          effects: [{ do: 'field', kind: 'mark', name: 'fauxpaw', on: 'chosen' }],
        },
      ],
    },
  ],
  puzzlemaster: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'puzzle',
          label: 'marks the drunk',
          when: CREATION,
          choose: [storyteller(NOT_SELF)],
          effects: [{ do: 'field', kind: 'mark', name: 'puzzle', on: 'chosen' }],
        },
      ],
    },
  ],
  eviltwin: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'twin',
          label: 'marks the twin',
          when: CREATION,
          choose: [storyteller(FOE)],
          effects: [{ do: 'field', kind: 'mark', name: 'twin', on: 'chosen' }],
        },
        {
          id: 'again',
          label: 'marks a new twin',
          when: {
            kind: 'may',
            while: { any: [sided(GOOD, { ...GOOD, of: TWIN } as Test), sided(EVIL, { ...EVIL, of: TWIN } as Test)] },
          },
          choose: [storyteller(FOE)],
          effects: [
            { do: 'endFields', name: 'twin' },
            { do: 'field', kind: 'mark', name: 'twin', on: 'chosen' },
          ],
        },
      ],
    },
  ],
  gnome: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'amigo',
          label: 'marks the amigo',
          when: CREATION,
          choose: [storyteller({ all: [NOT_SELF, ALLY] })],
          effects: [{ do: 'field', kind: 'mark', name: 'amigo', on: 'chosen' }],
        },
      ],
    },
  ],
  // The reminder is on the player the Bounty Hunter was told: an evil one while they are sober at
  // their place, anyone otherwise. When that player has died it moves to the next one told.
  bountyhunter: [
    {
      id: 'shadow',
      parts: [
        {
          id: 'known',
          label: 'marks the player known',
          when: CREATION,
          choose: [storyteller({ all: [NOT_SELF, { any: [{ droisoned: 'holder' }, { is: { alignment: 'evil' } }] }] })],
          effects: [{ do: 'field', kind: 'mark', name: 'known', on: 'chosen' }],
        },
        {
          id: 'next',
          label: 'marks another',
          when: LATER,
          if: { registers: { alive: false }, of: { marked: 'known' } },
          choose: [
            storyteller({ all: [NOT_SELF, ALIVE, { any: [{ droisoned: 'holder' }, { is: { alignment: 'evil' } }] }] }),
          ],
          effects: [
            { do: 'endFields', name: 'known' },
            { do: 'field', kind: 'mark', name: 'known', on: 'chosen' },
          ],
        },
      ],
    },
  ],
};

/**
 * A Summoner's game has no Demon until the 3rd night, and does not end for the want of one while the
 * Summoner lives: through the first two days and the night after them. (With no ability to ask, `days`
 * counts the game's.)
 */
const SUMMON_DAYS: Test = { any: [{ days: 0 }, { days: 1 }, { days: 2 }] };
const SUMMONING: Test = {
  all: [
    // The Summoner's ability may be the Storyteller's to use, by a jinx.
    { any: [{ count: { is: { character: 'summoner', alive: true } }, min: 1 }, { held: 'summoner' }] },
    SUMMON_DAYS,
  ],
};
/** Good wins with no Demon alive; evil with two players left. Read in this order when a step ends. */
export const WINS: Win[] = [
  { side: 'good', when: { all: [{ count: { is: { type: 'demon', alive: true } }, max: 0 }, { not: SUMMONING }] } },
  { side: 'evil', when: { count: { all: [ALIVE, PLAYS] }, max: 2 } },
];

// Jinxes (theory J). Each is the Storyteller's rule about two characters: `parts` are what the
// Storyteller holds for it, working whether or not either ability does, and `alters` is what it changes
// in an ability that is someone else's. One with neither is words only: what someone is told, a limit
// on setup, or a rule about an ability that is itself a note.

/** A nomination today, by that Demon, of whoever the event is of. */
const BY = (demon: string): Test => ({
  recorded: {
    event: 'nominated',
    whom: { same: ['it', 'subject'] },
    by: { is: { character: demon } },
    since: 'today',
  },
});
const IN_PLAY = (character: string): Test => ({ count: { is: { character } }, min: 1 });
const LIVES = (character: string): Test => ({ count: { is: { character, alive: true } }, min: 1 });
const GOOD_WINS: Effect = { do: 'win', side: 'good' };
/**
 * "If the Leviathan nominates and executes the player X chose": the choice is noted as it is made,
 * if X's ability was working, and read when that player is executed.
 */
const chosenThenExecuted = (character: string, demon = 'leviathan'): Part[] => [
  {
    id: 'chosen',
    when: { kind: 'trigger', on: { event: 'chooses', whom: ANYONE } },
    if: { all: [{ is: { character }, of: 'actor' }, { not: { droisoned: 'actor' } }] },
    effects: [{ do: 'field', kind: 'mark', name: 'chosen', on: 'subject', until: dusk() }],
  },
  {
    id: 'executed',
    when: {
      kind: 'trigger',
      on: { event: 'dies', whom: { same: ['it', { marked: 'chosen' }] }, cause: 'execution' },
    },
    if: BY(demon),
    effects: [GOOD_WINS],
  },
];
/** "If X nominates and executes the Soldier, good wins." */
const soldierExecuted = (demon: string): Part[] => [
  {
    id: 'executed',
    when: { kind: 'trigger', on: { event: 'dies', whom: { is: { character: 'soldier' } }, cause: 'execution' } },
    if: BY(demon),
    effects: [GOOD_WINS],
  },
];
/** "If X is in play and the Grandchild dies by execution, evil wins." */
const grandchildExecuted = (demon: string): Part[] => [
  {
    id: 'executed',
    when: {
      kind: 'trigger',
      on: { event: 'dies', whom: { under: { character: 'grandmother', name: 'grandchild' } }, cause: 'execution' },
    },
    if: IN_PLAY(demon),
    effects: [{ do: 'win', side: 'evil' }],
  },
];
/**
 * "Each night*, X chooses an alive good player (different to previous nights)": a part more for X,
 * the same one whichever of its jinxes give it.
 */
const nightChoice = (demon: string): Alteration => ({
  character: demon,
  with: {
    id: 'choose',
    label: 'chooses a good player',
    when: LATER,
    choose: [player({ all: [ALIVE, GOOD, { not: { same: ['it', { picked: 'choose' }] } }] })],
    effects: [
      {
        do: 'note',
        text: 'A chosen Farmer, Ravenkeeper or Sage uses their ability and does not die; a chosen Banshee dies and has hers.',
      },
    ],
  },
});
/** That choice, as the chosen player's ability meets it. */
const CHOSEN_BY = (demon: string): Test => ({ all: [{ is: { character: demon }, of: 'actor' }, { phase: 'night' }] });
/** "A chosen Banshee dies & gains their ability": the death is the rule's, and her powers are her ability's. */
const chosenBanshee = (demon: string): Pick<Jinx, 'parts' | 'alters'> => ({
  parts: [
    {
      id: 'dies',
      when: { kind: 'trigger', on: { event: 'chooses', whom: { is: { character: 'banshee', alive: true } } } },
      if: CHOSEN_BY(demon),
      effects: [kill('subject')],
    },
  ],
  alters: [
    nightChoice(demon),
    {
      character: 'banshee',
      with: {
        id: 'death.' + demon,
        when: { kind: 'trigger', on: { event: 'dies', whom: SELF } },
        if: { recorded: { event: 'chose', by: { is: { character: demon } }, whom: SELF, since: 'tonight' } },
        effects: [{ do: 'field', kind: 'voteWeight', on: 'holder', weight: 2, unsourced: true }],
      },
    },
  ],
});
/** "A chosen Farmer uses their ability but does not die." */
const chosenFarmer = (demon: string): Pick<Jinx, 'alters'> => ({
  alters: [
    nightChoice(demon),
    {
      character: 'farmer',
      with: {
        id: 'chosen.' + demon,
        when: { kind: 'trigger', on: { event: 'chooses', whom: SELF } },
        if: CHOSEN_BY(demon),
        choose: [storyteller({ all: [ALIVE, NOT_SELF, { registers: { alignment: 'good' } }] })],
        effects: [{ do: 'change', on: 'chosen', to: { character: 'farmer' } }],
      },
    },
  ],
});
/** "If the living Summoner has no ability, the Storyteller has the Summoner ability" (A14), while a Demon is still to come. */
const STORYTELLER_SUMMONS: Effect = {
  do: 'gain',
  by: 'storyteller',
  ability: { character: 'summoner' },
  binding: 'unbound',
};
const summonerUnder = (character: string, kind: 'droison' | 'noAbility'): Part[] => [
  {
    id: 'held',
    when: {
      kind: 'rest',
      while: {
        all: [
          { count: { all: [{ is: { character: 'summoner', alive: true } }, { under: { character, kind } }] }, min: 1 },
          { not: { held: 'summoner' } },
          SUMMON_DAYS,
        ],
      },
    },
    effects: [STORYTELLER_SUMMONS],
  },
];
/** "If the Storyteller would gain the X ability": what happens in its place, to whoever the Storyteller names. */
const wouldGain = (character: string, effects: Effect[]): Alteration => ({
  character: 'plaguedoctor',
  part: 'death',
  instead: { if: { names: 'chosen', as: character }, effects },
});
const MINION_GAINS_IT: Effect[] = [{ do: 'grant', to: { chosen: 1 }, ability: 'chosen', binding: 'unbound' }];
const PLAYER_BECOMES_IT: Effect[] = [{ do: 'change', on: { chosen: 1 }, to: 'chosen' }];
/** "X has no ability" while the other is in play. */
const noAbilityWhile = (character: string, other: string): Part[] => [
  {
    id: 'none',
    when: STANDING,
    if: IN_PLAY(other),
    effects: [{ do: 'field', kind: 'noAbility', on: { holding: { character } } }],
  },
];
/** "If the Vizier loses their ability [to X], they cannot die during the day." */
const vizierSafeUnder = (character: string, kind: 'droison' | 'noAbility'): Part[] => [
  {
    id: 'safe',
    when: {
      kind: 'trigger',
      on: { event: 'killed', whom: { all: [{ is: { character: 'vizier' } }, { under: { character, kind } }] } },
    },
    if: { phase: 'day' },
    effects: [{ do: 'answer', with: 'nothing' }],
  },
];
const NO_EXECUTION: Test = { not: { recorded: { event: 'executed', since: 'today' } } };
/**
 * "If the Pit-Hag turns an evil player into X": whoever holds the ability is X, and was evil when a
 * Pit-Hag chose them (the record keeps how they were, D6).
 */
const MADE_EVIL = (character: string): Test => ({
  all: [
    { is: { character }, of: 'holder' },
    {
      recorded: {
        event: 'chose',
        by: { is: { character: 'pithag' } },
        whom: { all: [{ same: ['it', 'holder'] }, { is: { alignment: 'evil' } }] },
        since: 'ever',
      },
    },
  ],
});
/** "If the Demon has the X ability": the Boffin's gift. */
const DEMON_HAS: Test = { is: { type: 'demon' }, of: 'holder' };
/** "They can't turn good due to their own ability": the part does nothing where it would turn such a holder good. */
const staysEvil = (character: string, part: string, such: Test): Alteration => ({
  character,
  part,
  unless: { all: [such, { is: { alignment: 'good' }, of: 'chosen' }] },
});
/** The Goon's: whoever chose them is drunk all the same, and the Goon does not turn. */
const goonStaysEvil = (jinx: string, such: Test): Alteration[] => {
  const turnsGood: Test = { all: [such, { is: { alignment: 'good' }, of: 'actor' }] };
  return [
    { character: 'goon', part: 'chosen', unless: turnsGood },
    {
      character: 'goon',
      with: {
        id: 'chosen.' + jinx,
        when: { kind: 'trigger', on: { event: 'chooses', whom: SELF, first: true } },
        if: turnsGood,
        effects: [droison('actor', dusk())],
      },
    },
  ];
};

export const JINXES: Record<string, Pick<Jinx, 'parts' | 'alters'>> = {
  // "If the Spy is (or has been) in play, the Damsel is poisoned." The rule is held from when both have been.
  'spy/damsel': {
    parts: [{ id: 'poisoned', when: STANDING, effects: [droison({ holding: { character: 'damsel' } })] }],
  },
  'widow/damsel': {
    parts: [{ id: 'poisoned', when: STANDING, effects: [droison({ holding: { character: 'damsel' } })] }],
  },
  'leviathan/soldier': { parts: soldierExecuted('leviathan') },
  'riot/soldier': { parts: soldierExecuted('riot') },
  'riot/monk': { parts: chosenThenExecuted('monk', 'riot') },
  'riot/innkeeper': { parts: chosenThenExecuted('innkeeper', 'riot') },
  'riot/exorcist': { parts: chosenThenExecuted('exorcist', 'riot') },
  'riot/grandmother': { parts: grandchildExecuted('riot') },
  // "Each night*, the Leviathan chooses an alive good player (different to previous nights)", and what
  // comes of choosing each of these four.
  'leviathan/banshee': chosenBanshee('leviathan'),
  'leviathan/farmer': chosenFarmer('leviathan'),
  'leviathan/ravenkeeper': { alters: [nightChoice('leviathan')] },
  'leviathan/sage': { alters: [nightChoice('leviathan')] },
  'riot/banshee': chosenBanshee('riot'),
  'riot/farmer': chosenFarmer('riot'),
  'riot/ravenkeeper': { alters: [nightChoice('riot')] },
  'riot/sage': { alters: [nightChoice('riot')] },
  // "The Mayor may choose to stop the riot. If they do so when only 1 Riot is alive, good wins. Otherwise, evil wins."
  'riot/mayor': {
    alters: [
      {
        character: 'mayor',
        with: {
          id: 'stop',
          label: 'stops the riot',
          when: { kind: 'day' },
          if: IN_PLAY('riot'),
          effects: [
            {
              do: 'when',
              if: { count: { is: { character: 'riot', alive: true } }, max: 1 },
              then: [GOOD_WINS],
              else: [{ do: 'win', side: 'evil' }],
            },
          ],
        },
      },
    ],
  },
  // "If the living Summoner has no ability, the Storyteller has the Summoner ability."
  'summoner/courtier': { parts: summonerUnder('courtier', 'droison') },
  'summoner/preacher': { parts: summonerUnder('preacher', 'noAbility') },
  // "If the living Summoner is removed from play, the Storyteller has the Summoner ability."
  'summoner/engineer': {
    parts: [
      {
        id: 'held',
        when: {
          kind: 'rest',
          while: {
            all: [{ count: { is: { character: 'summoner' } }, max: 0 }, { not: { held: 'summoner' } }, SUMMON_DAYS],
          },
        },
        effects: [STORYTELLER_SUMMONS],
      },
    ],
  },
  // "If Legion is summoned, all evil players become Legion."
  'legion/summoner': {
    alters: [
      {
        character: 'summoner',
        part: 'summon',
        instead: {
          if: { names: { chosen: 1 }, as: 'legion' },
          effects: [
            { do: 'change', on: 'chosen', to: { character: 'legion' } },
            { do: 'turn', on: 'chosen', to: 'evil' },
            { do: 'change', on: { each: { all: [EVIL, PLAYS] } }, to: { character: 'legion' } },
          ],
        },
      },
    ],
  },
  // "If the Storyteller would gain the X ability, a Minion gains it", or "a player becomes X".
  'plaguedoctor/fearmonger': { alters: [wouldGain('fearmonger', MINION_GAINS_IT)] },
  'plaguedoctor/goblin': { alters: [wouldGain('goblin', MINION_GAINS_IT)] },
  'plaguedoctor/scarletwoman': { alters: [wouldGain('scarletwoman', MINION_GAINS_IT)] },
  'plaguedoctor/spy': { alters: [wouldGain('spy', MINION_GAINS_IT)] },
  'plaguedoctor/wraith': { alters: [wouldGain('wraith', MINION_GAINS_IT)] },
  'plaguedoctor/boomdandy': { alters: [wouldGain('boomdandy', PLAYER_BECOMES_IT)] },
  'plaguedoctor/eviltwin': { alters: [wouldGain('eviltwin', PLAYER_BECOMES_IT)] },
  'plaguedoctor/marionette': { alters: [wouldGain('marionette', PLAYER_BECOMES_IT)] },
  'plaguedoctor/baron': {
    alters: [
      wouldGain('baron', [{ do: 'note', text: 'Up to two players become Outsiders, as the Storyteller says.' }]),
    ],
  },
  'leviathan/monk': { parts: chosenThenExecuted('monk') },
  'leviathan/innkeeper': { parts: chosenThenExecuted('innkeeper') },
  'leviathan/exorcist': { parts: chosenThenExecuted('exorcist') },
  // "If the Leviathan is in play and the Grandchild dies by execution, evil wins."
  'leviathan/grandmother': { parts: grandchildExecuted('leviathan') },
  // "If the Leviathan and the Mayor are alive on day 5 & no execution occurs, good wins."
  'leviathan/mayor': {
    parts: [
      {
        id: 'day5',
        when: {
          kind: 'rest',
          while: { all: [{ days: 5 }, { phase: 'night' }, LIVES('leviathan'), LIVES('mayor'), NO_EXECUTION] },
        },
        effects: [GOOD_WINS],
      },
    ],
    alters: [{ character: 'leviathan', part: 'day5', unless: { all: [LIVES('mayor'), NO_EXECUTION] } }],
  },
  // "If the Slayer slays the Lleech host, the host dies."
  'lleech/slayer': {
    parts: [
      {
        id: 'slain',
        when: { kind: 'trigger', on: { event: 'chooses', whom: { under: { character: 'lleech', name: 'host' } } } },
        if: { all: [{ is: { character: 'slayer' }, of: 'actor' }, { not: { droisoned: 'actor' } }, { phase: 'day' }] },
        effects: [kill('subject')],
      },
    ],
  },
  // "If the Vizier is in play, the Magician has no ability but is immune to the Vizier's ability."
  'magician/vizier': {
    parts: noAbilityWhile('magician', 'vizier'),
    alters: [
      {
        character: 'vizier',
        part: 'execute',
        unless: { is: { character: 'magician' }, of: { last: { event: 'nominated', since: 'today' } } },
      },
    ],
  },
  'legion/engineer': { parts: noAbilityWhile('engineer', 'legion') },
  'legion/hatter': { parts: noAbilityWhile('hatter', 'legion') },
  // "If Legion died by execution today, Legion keeps their ability."
  'legion/minstrel': {
    alters: [
      {
        character: 'minstrel',
        part: 'music',
        with: {
          id: 'music',
          when: { kind: 'trigger', on: { event: 'dies', whom: { is: { type: 'minion' } }, cause: 'execution' } },
          effects: [
            {
              do: 'field',
              kind: 'droison',
              on: { each: { all: [NOT_SELF, PLAYS, { not: { is: { character: 'legion' } } }] } },
              together: true,
              until: dusk(2),
            },
          ],
          note: 'The Minstrel might learn that they are Legion.',
        },
      },
    ],
  },
  // "If the Preacher chooses Legion, Legion keeps their ability."
  'legion/preacher': {
    alters: [{ character: 'preacher', part: 'preach', unless: { is: { character: 'legion' }, of: 'chosen' } }],
  },
  // "If the Pit-Hag turns an evil player into the Cult Leader, they can't turn good due to their own ability."
  'pithag/cultleader': { alters: [staysEvil('cultleader', 'follow', MADE_EVIL('cultleader'))] },
  'pithag/ogre': { alters: [staysEvil('ogre', 'follow', MADE_EVIL('ogre'))] },
  'pithag/goon': { alters: goonStaysEvil('pithag', MADE_EVIL('goon')) },
  // "If the Demon has the Cult Leader ability, they can't turn good due to this ability."
  'boffin/cultleader': { alters: [staysEvil('cultleader', 'follow', DEMON_HAS)] },
  'boffin/goon': { alters: goonStaysEvil('boffin', DEMON_HAS) },
  // "If the Exorcist chooses the Yaggababble, the Yaggababble does not kill tonight." The choice of a
  // working Exorcist is noted until dawn, and the Yaggababble's deaths read the note.
  'yaggababble/exorcist': {
    parts: [
      {
        id: 'exorcised',
        when: { kind: 'trigger', on: { event: 'chooses', whom: { is: { character: 'yaggababble' } } } },
        if: {
          all: [{ is: { character: 'exorcist' }, of: 'actor' }, { not: { droisoned: 'actor' } }, { phase: 'night' }],
        },
        effects: [{ do: 'field', kind: 'mark', name: 'exorcised', on: 'subject', until: dawn() }],
      },
    ],
    alters: [
      { character: 'yaggababble', part: 'kill', unless: { under: { kind: 'mark', name: 'exorcised' }, of: 'holder' } },
    ],
  },
  // "If the Mastermind is alive and the Lleech host dies by execution, the Lleech lives but loses their
  // ability." With no ability the Lleech's own "you die if your host is dead" does not come up.
  'lleech/mastermind': {
    parts: [
      {
        id: 'spared',
        when: {
          kind: 'trigger',
          on: { event: 'dies', whom: { under: { character: 'lleech', name: 'host' } }, cause: 'execution' },
        },
        if: LIVES('mastermind'),
        effects: [{ do: 'field', kind: 'noAbility', on: { holding: { character: 'lleech' } } }],
      },
    ],
  },
  'vizier/courtier': { parts: vizierSafeUnder('courtier', 'droison') },
  'vizier/preacher': { parts: vizierSafeUnder('preacher', 'noAbility') },
  // "The Summoner may summon a Pukka on the 2nd night instead of the 3rd."
  'summoner/pukka': {
    alters: [
      {
        character: 'summoner',
        with: {
          id: 'pukka',
          label: 'summons a Pukka early',
          when: LATER,
          if: { days: 1 },
          // "May": the Summoner is woken on the 2nd night, and may wait for the 3rd.
          choose: [{ ...player(), optional: true }],
          effects: [
            { do: 'change', on: 'chosen', to: { character: 'pukka' } },
            { do: 'turn', on: 'chosen', to: 'evil' },
          ],
          note: 'On the 2nd night, in place of the 3rd.',
        },
      },
    ],
  },
};
