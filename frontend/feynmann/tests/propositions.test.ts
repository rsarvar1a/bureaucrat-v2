import { expect } from 'bun:test';
import { dayExecution, onBlock, openNomination, registersAlive } from '../src/engine/day';
import { reading } from '../src/engine/derive';
import { happened } from '../src/engine/record';
import { stable } from '../src/engine/settle';
import type { Test } from '../src/pack/ability';
import { Table } from './clocktower';
import { props } from './kernel';

const test = props('propositions', 'Propositions');

// Propositions 1 to 46 of the formal theory (docs/causal/propositions), each played with the
// characters of its proof and held to its claim. Propositions 47 to 53 are `steps.test.ts`.
//
// What a claim says of a telling ("is told", "learns") is outside the engine, which keeps no
// beliefs: such a proposition is checked as far as the state goes, and where the telling is of a
// condition the engine can read ("a Minion nominated today"), by what a true telling of it would be.
// A `todo` is the rest of a claim that is a telling and nothing else.

/** The droison fields of an ability, live or not. */
const fieldsOf = (t: Table, instance: string) =>
  t.world.fields.filter((f) => f.source === instance && (f.kind ?? 'droison') === 'droison' && !f.expired);
/** Every set of these fields that is stable (A9), as sorted lists of their places in the list given. */
const stableSets = (t: Table, live: string[]): number[][] => {
  const found: number[][] = [];
  for (let mask = 0; mask < 1 << live.length; mask += 1) {
    const set = live.filter((_, at) => (mask >> at) & 1);
    if (stable(t.world, live, new Set(set))) found.push(set.map((id) => live.indexOf(id)));
  }
  return found;
};
const secondNight = (t: Table) => t.clock('night', 'day', 'dusk', 'night');
/** A claim that is a telling, which the engine does not keep: there is nothing to run, so it is only named. */
const waits = (claim: string) =>
  test.todo(claim, () => {
    throw new Error('The engine keeps no tellings.');
  });
/** What the Town Crier is told, if truly: a Minion nominated today, as they registered then (D6). */
const MINION_NOMINATED: Test = {
  recorded: { event: 'nominated', by: { registers: { type: 'minion' } }, since: 'today' },
};
const open = (t: Table) => t.world.asked.filter((ask) => ask.open).map((ask) => ask.part);

test.section('Grants');

test("1: a poisoned Boffin's gift is dormant for the night, and the same instance after it", () => {
  const t = new Table([
    ['Bo', 'boffin'],
    ['Dem', 'imp'],
    ['Po', 'poisoner'],
  ]);
  t.run('Bo', 'grant', [{ character: 'dreamer' }]).clock('night');
  const dre = t.ability('Dem', 'dreamer');
  expect(t.stateOf(dre)).toBe('functional');
  t.run('Po', 'poison', ['Bo']);
  expect(t.stateOf(dre)).toBe('dormant');
  t.clock('day', 'dusk');
  expect(t.stateOf(dre)).toBe('functional');
  expect(t.ability('Dem', 'dreamer')).toBe(dre);
});

test('2: the drunkenness follows the Philosopher ability: the real Dreamer sobers for the night', () => {
  const t = new Table([
    ['Phi', 'philosopher'],
    ['Rea', 'dreamer'],
    ['Po', 'poisoner'],
  ]);
  t.clock('night').run('Phi', 'choose', [{ character: 'dreamer' }]);
  expect(t.forces()).toEqual(['philosopher>Rea']);
  expect(t.state('Rea')).toBe('dormant');
  t.run('Po', 'poison', ['Phi']);
  expect([t.state('Phi', 'philosopher'), t.state('Phi', 'dreamer')]).toEqual(['dormant', 'dormant']);
  expect(t.droisoned('Rea')).toBe(false);
  expect(t.state('Rea')).toBe('functional');
  t.clock('day', 'dusk');
  expect([t.state('Phi', 'philosopher'), t.state('Phi', 'dreamer')]).toEqual(['functional', 'functional']);
  expect(t.droisoned('Rea')).toBe(true);
  expect(t.state('Rea')).toBe('dormant');
});

/** Proposition 4, which 5 and 6 go on from: the Demon's Philosopher ability, from the Alchemist's Boffin, chooses Alchemist. */
const hallmark = () => {
  const t = new Table([
    ['Ana', 'alchemist'],
    ['Dem', 'imp'],
    ['Po', 'poisoner'],
    ['Was', 'washerwoman'],
  ]);
  t.run('Ana', 'grant', [{ character: 'boffin' }]).run('Ana', 'grant', [{ character: 'philosopher' }], {}, 'boffin');
  t.clock('night').run('Dem', 'choose', [{ character: 'alchemist' }], {}, 'philosopher');
  t.run('Dem', 'grant', [{ character: 'scarletwoman' }], {}, 'alchemist');
  return {
    t,
    alc: t.ability('Ana', 'alchemist'),
    bof: t.ability('Ana', 'boffin'),
    phi: t.ability('Dem', 'philosopher'),
    al2: t.ability('Dem', 'alchemist'),
    min: t.ability('Dem', 'scarletwoman'),
  };
};

test('4: the hallmark case settles: the Alchemist is drunk, and what the Demon gained works', () => {
  const { t, alc, bof, phi, al2, min } = hallmark();
  expect(t.droisoned('Ana')).toBe(true);
  expect([alc, bof, phi].map((x) => t.stateOf(x))).toEqual(['dormant', 'dormant', 'dormant']);
  expect([al2, min].map((x) => t.stateOf(x))).toEqual(['functional', 'functional']);
  expect(t.forces()).toEqual(['philosopher>Ana']);
  expect(t.world.unsettled).toBe(false);
});

test("5: poisoned from outside, the Philosopher's field lapses, and latches again at dusk", () => {
  const { t, al2, min } = hallmark();
  t.run('Po', 'poison', ['Ana']);
  expect(t.forces()).toEqual(['poisoner>Ana']);
  expect(t.droisoned('Ana')).toBe(true);
  expect([al2, min].map((x) => t.stateOf(x))).toEqual(['functional', 'functional']);
  t.clock('day', 'dusk');
  expect(t.forces()).toEqual(['philosopher>Ana']);
  expect(t.droisoned('Ana')).toBe(true);
  expect([al2, min].map((x) => t.stateOf(x))).toEqual(['functional', 'functional']);
});

test('6: the Alchemist is executed: a husk, and everything beneath it gone', () => {
  const { t, alc, bof, phi, al2, min } = hallmark();
  // The Poisoner's night is played too: a bystander is poisoned until dusk.
  t.run('Po', 'poison', ['Was']).clock('day').execute('Ana');
  expect(t.stateOf(alc)).toBe('husk');
  expect([bof, phi, al2, min].map((x) => t.stateOf(x))).toEqual(['gone', 'gone', 'gone', 'gone']);
  expect(t.forces()).toEqual(['poisoner>Was']);
});

test('7: a Philosopher made the Klutz loses what was gained, and the Dreamer sobers', () => {
  const t = new Table([
    ['Phi', 'philosopher'],
    ['Rea', 'dreamer'],
    ['Pit', 'pithag'],
    ['Imp', 'imp'],
  ]);
  t.clock('night').run('Phi', 'choose', [{ character: 'dreamer' }]);
  const phi = t.ability('Phi', 'philosopher'),
    cop = t.ability('Phi', 'dreamer');
  expect(t.droisoned('Rea')).toBe(true);
  t.clock('day', 'dusk', 'night').run('Pit', 'change', ['Phi', { character: 'klutz' }]);
  expect(t.character('Phi')).toBe('klutz');
  expect([t.stateOf(phi), t.stateOf(cop)]).toEqual(['gone', 'gone']);
  expect(t.state('Phi', 'klutz')).toBe('functional');
  expect(t.droisoned('Rea')).toBe(false);
  expect(t.state('Rea')).toBe('functional');
});

test('8: the Boffin dies: "even if dead" does not keep the Demon\'s Heretic ability', () => {
  const t = new Table([
    ['Bo', 'boffin'],
    ['Dem', 'imp'],
    ['Rea', 'heretic'],
  ]);
  t.run('Bo', 'grant', [{ character: 'philosopher' }]).clock('night');
  t.run('Dem', 'choose', [{ character: 'heretic' }], {}, 'philosopher');
  const bof = t.ability('Bo'),
    phi = t.ability('Dem', 'philosopher'),
    her = t.ability('Dem', 'heretic');
  expect(t.droisoned('Rea')).toBe(true);
  t.play({ type: 'kill', player: t.id('Bo') });
  expect(t.stateOf(bof)).toBe('husk');
  expect([t.stateOf(phi), t.stateOf(her)]).toEqual(['gone', 'gone']);
  expect(t.droisoned('Rea')).toBe(false);
  expect(t.state('Rea')).toBe('functional');
});

test('15: an Alchemist poisoned when made is shown a pretence, which the grant makes real', () => {
  const made = () => {
    // An Alchemist at the table from the start is given the ability while the table is laid, where
    // nobody is poisoned. One the Pit-Hag makes of a poisoned player is poisoned as it is made.
    const t = new Table([
      ['Ana', 'washerwoman'],
      ['Po', 'poisoner'],
      ['Pit', 'pithag'],
    ]).usually('Po', 'poison', ['Ana']);
    secondNight(t)
      .run('Pit', 'change', ['Ana', { character: 'alchemist' }])
      .run('Ana', 'grant', [{ character: 'scarletwoman' }]);
    return t;
  };
  let t = made();
  const pretence = t.ability('Ana', 'scarletwoman');
  expect(t.stateOf(pretence)).toBe('phantom');
  expect(t.instance(pretence).phantom).toBe('pending');
  // Sober, the grant is made with the same selection: the same instance, now real.
  t.clock('day', 'dusk').run('Ana', 'grant', [{ character: 'scarletwoman' }]);
  expect(t.stateOf(pretence)).toBe('functional');
  expect(t.ability('Ana', 'scarletwoman')).toBe(pretence);
  // With another selection the pretence is replaced by a fresh instance.
  t = made();
  const other = t.ability('Ana', 'scarletwoman');
  t.clock('day', 'dusk').run('Ana', 'grant', [{ character: 'baron' }]);
  expect(t.instance(other).gone).toBe(true);
  expect(t.state('Ana', 'baron')).toBe('functional');
});

test('42: the Demon preaches its own Boffin: the Preacher ability ends, its marks with it, and a new gift is owed', () => {
  const t = new Table([
    ['Dem', 'imp'],
    ['Bo', 'boffin'],
    ['Wi', 'witch'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ]);
  t.run('Bo', 'grant', [{ character: 'preacher' }]);
  const pre = t.ability('Dem', 'preacher');
  t.clock('night').run('Dem', 'preach', ['Wi'], {}, 'preacher');
  expect(t.forces('noAbility')).toEqual(['preacher>Wi']);
  expect([t.state('Wi'), t.state('Bo'), t.stateOf(pre)]).toEqual(['husk', 'functional', 'functional']);
  t.clock('day', 'dusk', 'night').run('Dem', 'preach', ['Bo'], {}, 'preacher');
  // Removing is not suspending: the mark ended its own source, and is in force at no tick.
  expect(t.stateOf(pre)).toBe('gone');
  expect(t.forces('noAbility')).toEqual([]);
  expect(t.world.fields.filter((f) => f.kind === 'noAbility' && reading(t.world).live(f))).toEqual([]);
  expect([t.state('Bo'), t.state('Wi')]).toEqual(['functional', 'functional']);
  // The Boffin's grant is owed again, selected anew (P5d).
  expect(open(t)).toEqual(['grant']);
  t.run('Bo', 'grant', [{ character: 'dreamer' }]);
  expect(t.holds('Dem')).toEqual(['imp', 'dreamer']);
  expect(t.state('Dem', 'dreamer')).toBe('functional');
  expect(t.instance(pre).gone).toBe(true);
});

test('43: a preached Boffin is freed: the old gift is not back, the new one is chosen afresh and goes in turn', () => {
  const t = new Table([
    ['Dem', 'imp'],
    ['Bo', 'boffin'],
    ['Pre', 'preacher'],
    ['Po', 'poisoner'],
    ['A', 'washerwoman'],
  ])
    .usually('Po', 'poison', ['A'])
    .usually('Pre', 'preach', ['A'])
    .usually('Dem', 'kill', ['A']);
  t.run('Bo', 'grant', [{ character: 'dreamer' }]);
  const dre = t.ability('Dem', 'dreamer');
  t.clock('night').run('Pre', 'preach', ['Bo']);
  expect(t.forces('noAbility')).toEqual(['preacher>Bo']);
  expect([t.state('Bo'), t.stateOf(dre)]).toEqual(['husk', 'gone']);
  // A Boffin with no ability owes nothing.
  expect(open(t)).toEqual([]);
  // The next night the Preacher is poisoned: the removal lapses, and the grant is made with a selection of its own.
  t.clock('day', 'dusk', 'night').run('Po', 'poison', ['Pre'], { 'Bo/grant': [{ character: 'sage' }] });
  expect(t.forces('noAbility')).toEqual([]);
  expect(t.forces()).toEqual(['poisoner>Pre']);
  expect(t.state('Bo')).toBe('functional');
  const g2 = t.ability('Dem', 'sage');
  expect([t.stateOf(g2), t.stateOf(dre)]).toEqual(['functional', 'gone']);
  // At dusk the Preacher is sober: the removal is in force again, and the new gift is gone in turn.
  t.clock('day', 'dusk');
  expect(t.forces('noAbility')).toEqual(['preacher>Bo']);
  expect([t.state('Bo'), t.stateOf(g2)]).toEqual(['husk', 'gone']);
  expect(t.holds('Dem')).toEqual(['imp']);
});

test.section('Droison that depends on itself');

test('3: a Sailor who drunks themself is drunk: the empty set is not stable', () => {
  const t = new Table([
    ['Sal', 'sailor'],
    ['Oth', 'washerwoman'],
  ]);
  t.clock('night').run('Sal', 'drink', ['Oth'], { 'Sal/drink/either': 0 });
  expect(t.droisoned('Sal')).toBe(true);
  expect(t.state('Sal')).toBe('dormant');
  const live = fieldsOf(t, t.ability('Sal')).map((f) => f.id);
  expect(live).toHaveLength(1);
  expect(stableSets(t, live)).toEqual([[0]]);
});

/**
 * Proposition 12: two who can each poison the other, and a Courtier. As the proposition casts them (a
 * Poisoner and an Alchemist with the Poisoner's ability) they share a place and choose in one tick
 * (S1), so neither is "the second to choose"; that tick is `lawful.test.ts`. One after the other is a
 * Pukka in the Poisoner's seat, whose place is later and whose poison lasts.
 */
const twoPoisoners = () => {
  const t = new Table([
    ['A', 'pukka'],
    ['B', 'alchemist'],
    ['C', 'courtier'],
    ['D', 'washerwoman'],
  ]);
  // The first night: B, sober, poisons a bystander; then the Pukka poisons B, and B's poison is out of force.
  t.run('B', 'grant', [{ character: 'poisoner' }])
    .clock('night')
    .run('B', 'poison', ['D'], {}, 'poisoner')
    .run('A', 'poison', ['B']);
  return t;
};

test('12: history 1: the second to choose is already poisoned, and makes nothing', () => {
  const t = twoPoisoners();
  expect(t.forces()).toEqual(['pukka>B']);
  t.clock('day', 'dusk', 'night').run('B', 'poison', ['A'], {}, 'poisoner');
  expect(fieldsOf(t, t.ability('B', 'poisoner'))).toHaveLength(0);
  expect(t.forces()).toEqual(['pukka>B']);
});

test('12: history 2: the same tokens and live fields, and the other one is poisoned', () => {
  // As the proposition casts it (a Poisoner, with durations set aside), history 2 is no night that can
  // be played: the Alchemist would choose after the Courtier, whose place comes after the Poisoner's
  // (S5), and a Poisoner's poison is gone by the next night. A Pukka in the Poisoner's seat is a
  // history that can be: its poison lasts, the Courtier makes it drunk the night after, the Alchemist
  // then poisons it, and the Courtier is executed while that poison still holds.
  const t = twoPoisoners();
  expect(t.forces()).toEqual(['pukka>B']);
  // The second night: B is poisoned and makes nothing (history 1), then the Courtier chooses the Pukka.
  t.clock('day', 'dusk', 'night')
    .run('B', 'poison', ['A'], {}, 'poisoner')
    .run('C', 'drunk', [{ character: 'pukka' }, 'A']);
  expect(t.forces()).toEqual(['courtier>A']);
  t.run('A', 'poison', ['D']);
  // The third night: B is sober, and poisons A. The drunk Pukka's choices change nothing.
  t.clock('day', 'dusk', 'night').run('B', 'poison', ['A'], {}, 'poisoner').run('A', 'poison', ['D']);
  expect(t.forces()).toEqual(['courtier>A', 'poisoner>A']);
  // The Courtier is executed: its drunkenness goes, and the game stays where it was.
  t.clock('day').execute('C');
  expect(t.forces()).toEqual(['poisoner>A']);
  expect(t.droisoned('B')).toBe(false);
  expect([t.state('A'), t.state('B', 'poisoner')]).toEqual(['dormant', 'functional']);
  // (i) With both live, each alone and both together are stable, and neither is not.
  const e1 = fieldsOf(t, t.ability('A'))[0]!.id,
    e2 = fieldsOf(t, t.ability('B', 'poisoner'))[0]!.id;
  expect(stableSets(t, [e1, e2])).toEqual([[0], [1], [0, 1]]);
});

test('17: three in a ring are all droisoned, until one runs out', () => {
  const t = new Table([
    ['Cou', 'courtier'],
    ['Poi', 'poisoner'],
    ['Phi', 'philosopher'],
    ['Was', 'washerwoman'],
  ]);
  // The Poisoner's place is before the Courtier's: a bystander is poisoned, until the Poisoner is drunk.
  t.clock('night')
    .run('Poi', 'poison', ['Was'])
    .run('Cou', 'drunk', [{ character: 'poisoner' }, 'Poi']);
  expect(t.forces()).toEqual(['courtier>Poi']);
  t.clock('day', 'dusk', 'night').run('Phi', 'choose', [{ character: 'courtier' }]);
  expect(t.forces()).toEqual(['philosopher>Cou']);
  t.run('Poi', 'poison', ['Phi']);
  expect(t.forces()).toEqual(['courtier>Poi', 'philosopher>Cou', 'poisoner>Phi']);
  expect(['Cou', 'Poi', 'Phi'].map((name) => t.droisoned(name))).toEqual([true, true, true]);
  // (i) With all three live, the one stable set is all three.
  const live = [t.ability('Cou'), t.ability('Phi', 'philosopher'), t.ability('Poi')].map((x) => fieldsOf(t, x)[0]!.id);
  expect(stableSets(t, live)).toEqual([[0, 1, 2]]);
  t.clock('day', 'dusk');
  expect(t.forces()).toEqual(['philosopher>Cou']);
  expect(['Cou', 'Poi', 'Phi'].map((name) => t.droisoned(name))).toEqual([true, false, false]);
});

test('41: two Minstrels fire on one death: everyone is drunk, and the Acrobat dies whoever they choose', () => {
  for (const chosen of ['Pix', 'Phi', 'A']) {
    const t = new Table([
      ['Pix', 'pixie'],
      ['Phi', 'philosopher'],
      ['Min', 'poisoner'],
      ['App', 'apprentice'],
      ['Imp', 'imp'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ])
      .usually('Min', 'poison', ['A'])
      .usually('Imp', 'kill', ['A'])
      .usually('App', 'watch', ['B'], {}, 'acrobat');
    t.play({ type: 'setAlignment', player: t.id('App'), alignment: 'good' });
    t.run('App', 'good', [{ character: 'acrobat' }]);
    // The Pixie's Minstrel ability, as she comes by it: poisoned at her place she is told a character
    // not in play, and gains it when the player marked dies, mad about it (the Storyteller's to judge).
    t.clock('night')
      .run('Min', 'poison', ['Pix'])
      .run('Pix', 'tokens', ['B', { character: 'minstrel' }]);
    t.clock('day', 'dusk', 'night').run('Phi', 'choose', [{ character: 'minstrel' }]);
    t.run('Imp', 'kill', ['B'], { 'Pix/gain/either': 0 });
    expect([t.state('Pix', 'minstrel'), t.state('Phi', 'minstrel'), t.state('App', 'acrobat')]).toEqual([
      'functional',
      'functional',
      'functional',
    ]);
    t.clock('day').execute('Min');
    // (ii) Both fields are in force, each holding the other's source down.
    expect(t.forces().filter((line) => line.startsWith('minstrel>'))).toHaveLength(2);
    expect(['Pix', 'Phi', 'Imp', 'A', 'B'].map((name) => t.droisoned(name))).toEqual([true, true, true, true, true]);
    expect(t.droisoned('App')).toBe(false);
    expect(t.world.alternatives).toEqual([]);
    // (iii) A Traveller is not in the music, so the Acrobat's ability works, and whoever is chosen is drunk.
    t.clock('dusk', 'night').run('App', 'watch', [chosen], {}, 'acrobat');
    expect(t.alive('App')).toBe(false);
  }
});

test.section('Death and revival');

/** Proposition 9, which 10 goes on from: a Philosopher who gained the Heretic's ability dies. */
const hereticPhilosopher = () => {
  const t = new Table([
    ['Phi', 'philosopher'],
    ['Rea', 'heretic'],
    ['Pro', 'professor'],
    ['Imp', 'imp'],
  ]).usually('Imp', 'kill', ['Phi']);
  t.clock('night').run('Phi', 'choose', [{ character: 'heretic' }]);
  const phi = t.ability('Phi', 'philosopher'),
    her = t.ability('Phi', 'heretic');
  t.play({ type: 'kill', player: t.id('Phi') });
  return { t, phi, her };
};

test("9: a dead Philosopher's gained Heretic ability works, and the real Heretic sobers", () => {
  const { t, phi, her } = hereticPhilosopher();
  expect(t.stateOf(phi)).toBe('husk');
  expect(t.stateOf(her)).toBe('functional');
  expect(t.droisoned('Rea')).toBe(false);
  expect(t.state('Rea')).toBe('functional');
});

test('10: revived by the Professor, the Philosopher is a fresh one, and the Heretic ability is gone', () => {
  const { t, phi, her } = hereticPhilosopher();
  t.clock('day', 'dusk', 'night').run('Pro', 'revive', ['Phi']);
  expect(t.alive('Phi')).toBe(true);
  expect([t.stateOf(phi), t.stateOf(her)]).toEqual(['gone', 'gone']);
  const ph2 = t.ability('Phi', 'philosopher');
  expect(ph2).not.toBe(phi);
  expect(t.stateOf(ph2)).toBe('functional');
  expect(t.instance(ph2).spentParts ?? []).toEqual([]);
  expect(t.droisoned('Rea')).toBe(false);
});

test('11: a revived Investigator holds a new instance, with its own first occasion', () => {
  const t = new Table([
    ['Inv', 'investigator'],
    ['Pro', 'professor'],
    ['Imp', 'imp'],
  ]);
  const inv = t.ability('Inv');
  t.clock('night').play({ type: 'kill', player: t.id('Inv') });
  // The Imp has to choose: a dead player, and nothing comes of it.
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Inv']).run('Pro', 'revive', ['Inv']);
  const in2 = t.ability('Inv');
  expect(in2).not.toBe(inv);
  expect(t.instance(inv).gone).toBe(true);
  expect(t.stateOf(in2)).toBe('functional');
});
waits('11: the revived Investigator is told again: a telling, which the engine does not keep');

test.section('What a holder is shown');

test('13: an Investigator poisoned on the first night is dormant when called, and owed nothing later', () => {
  const t = new Table([
    ['Inv', 'investigator'],
    ['Po', 'poisoner'],
  ]);
  t.clock('night').run('Po', 'poison', ['Inv']);
  expect(t.state('Inv')).toBe('dormant');
  t.clock('day', 'dusk');
  expect(t.state('Inv')).toBe('functional');
  expect(t.world.asked).toEqual([]);
});
waits('13: what the poisoned Investigator is told need not be true: a telling, which the engine does not keep');

test('14: a poisoned Philosopher who chooses has used the choice, and gains nothing, ever', () => {
  // The Philosopher's place is before the Poisoner's (S5), and a Poisoner's poison is gone by the next
  // night, so no Poisoner has a Philosopher choose poisoned. A Courtier's three nights do.
  const t = new Table([
    ['Phi', 'philosopher'],
    ['Rea', 'dreamer'],
    ['Cou', 'courtier'],
  ]);
  t.clock('night').run('Cou', 'drunk', [{ character: 'philosopher' }, 'Phi']);
  t.clock('day', 'dusk', 'night').run('Phi', 'choose', [{ character: 'dreamer' }]);
  const phi = t.ability('Phi', 'philosopher'),
    cop = t.ability('Phi', 'dreamer');
  expect(t.instance(phi).spentParts).toEqual(['choose']);
  expect(t.stateOf(cop)).toBe('phantom');
  expect(reading(t.world).presents(cop)).toBe(true);
  expect(fieldsOf(t, phi)).toHaveLength(0);
  expect(t.state('Rea')).toBe('functional');
  // The Courtier's three nights and three days end at the third dusk.
  t.clock('day', 'dusk');
  expect(t.stateOf(phi)).toBe('dormant');
  t.clock('night', 'day', 'dusk');
  expect(t.stateOf(phi)).toBe('functional');
  expect(t.stateOf(cop)).toBe('phantom');
  // The next night's call reaches a Philosopher who works: the pretence lapses, and there is no asking again.
  t.clock('night');
  expect(t.instance(cop).gone).toBe(true);
  expect(t.refusal(() => t.run('Phi', 'choose', [{ character: 'dreamer' }]))).toContain('already been used');
  expect(t.world.instances.filter((x) => x.holder === t.id('Phi') && !x.gone).map((x) => x.ability)).toEqual([
    'philosopher',
  ]);
  expect(t.droisoned('Rea')).toBe(false);
});

test('16: a Marionette shown the Lunatic is shown the Imp: a phantom of a phantom, never functional', () => {
  const t = new Table([
    ['Mar', 'marionette'],
    ['Dem', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ]);
  expect(open(t)).toEqual(['believe']);
  t.run('Mar', 'believe', [{ character: 'lunatic' }]);
  const lun = t.ability('Mar', 'lunatic');
  // The Lunatic's ability presents, so its own making runs and selects again (Y3).
  expect([t.stateOf(lun), reading(t.world).presents(lun)]).toEqual(['phantom', true]);
  expect(open(t)).toEqual(['believe']);
  t.run('Mar', 'believe', [{ character: 'imp' }], {}, 'lunatic');
  const im2 = t.ability('Mar', 'imp');
  expect([t.instance(lun).source, t.instance(im2).source]).toEqual([t.ability('Mar', 'marionette'), lun]);
  expect([t.stateOf(im2), reading(t.world).presents(im2)]).toEqual(['phantom', true]);
  expect(t.shown('Mar')).toBe('imp');
  expect([t.character('Mar'), t.alignment('Mar')]).toEqual(['marionette', 'evil']);
  // Woken each night to choose, the pretended Imp kills nobody, and does not lapse (Y5).
  // The Imp's place is one tick (S1): the Imp chooses there too, and its choice dies.
  secondNight(t).together([
    ['Mar', 'kill', ['A'], 'imp'],
    ['Dem', 'kill', ['B']],
  ]);
  expect([t.alive('A'), t.alive('B')]).toEqual([true, false]);
  expect([t.stateOf(lun), t.stateOf(im2)]).toEqual(['phantom', 'phantom']);
  expect(t.shown('Dem')).toBe('imp');
});
waits('16: the Demon is told who the Marionette is: a telling, which the engine does not keep');

test.section('Triggers and the night sheet');

test('18: a Sweetheart killed in the night makes the Empath drunk from the death', () => {
  const t = new Table([
    ['Imp', 'imp'],
    ['Swe', 'sweetheart'],
    ['Emp', 'empath'],
    ['A', 'washerwoman'],
    ['B', 'chef'],
  ]);
  secondNight(t).run('Imp', 'kill', ['Swe'], { 'Swe/death': ['Emp'] });
  expect(t.alive('Swe')).toBe(false);
  expect(t.droisoned('Emp')).toBe(true);
  // It was done in the tick of the death: nothing of the step is open, and the drunkenness outlasts the night.
  expect(t.world.asked.filter((ask) => ask.open)).toEqual([]);
  t.clock('day', 'dusk', 'night');
  expect(t.droisoned('Emp')).toBe(true);
});

test('19: a Poppy Grower executed while poisoned has missed it for good', () => {
  const play = (poisoned: boolean) => {
    const t = new Table([
      ['Poi', 'poisoner'],
      ['Pop', 'poppygrower'],
      ['Imp', 'imp'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ]);
    t.clock('night').run('Poi', 'poison', [poisoned ? 'Pop' : 'A']);
    return t.clock('day').execute('Pop');
  };
  const t = play(true);
  expect(t.log).toContain('judged before the event: not functional');
  expect(t.log).not.toContain('learn who each other are');
  t.clock('dusk', 'night');
  expect(t.droisoned('Pop')).toBe(false);
  // Sober at the death, they learn it in the tick of the death (R78).
  expect(play(false).log).toContain('Minions and Demons learn who each other are');
});

// Proposition 20 as first proved had the swap wait for the Barber's place on the night's sheet, with
// nothing judged there. It is made in the tick of the death (R78): the Demon's choice comes with the
// step that kills the Barber, and the ability is judged as it stood just before.
test('20: the swap is made in the tick of the Barber’s death: sober then it is made, poisoned then there is none', () => {
  for (const poisoned of [false, true]) {
    const t = new Table([
      ['Bar', 'barber'],
      ['Dem', 'imp'],
      ['Poi', 'poisoner'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ]);
    t.clock('night')
      .run('Poi', 'poison', [poisoned ? 'Bar' : 'Dem'])
      .clock('day')
      .execute('Bar', { 'Bar/death': ['A', 'B'] });
    // A poisoned Demon chooses all the same: nothing of its own ability is used.
    expect([t.character('A'), t.character('B')]).toEqual(
      poisoned ? ['washerwoman', 'empath'] : ['empath', 'washerwoman'],
    );
    expect(t.world.asked.filter((ask) => ask.open)).toEqual([]);
  }
});

test('20: the swap made, a later poison of the dead Barber undoes nothing', () => {
  const t = new Table([
    ['Bar', 'barber'],
    ['Dem', 'imp'],
    ['Poi', 'poisoner'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ]);
  t.clock('night')
    .run('Poi', 'poison', ['A'])
    .clock('day')
    .execute('Bar', { 'Bar/death': ['A', 'B'] });
  t.clock('dusk', 'night').run('Poi', 'poison', ['Bar']);
  expect([t.droisoned('Bar'), t.character('A'), t.character('B'), t.holds('A')]).toEqual([
    true,
    'empath',
    'washerwoman',
    ['empath'],
  ]);
});

test('21: the Scarlet Woman becomes the Demon in the tick the Demon dies; poisoned then, never', () => {
  const play = (poisoned: boolean) => {
    const t = new Table([
      ['Imp', 'imp'],
      ['Sca', 'scarletwoman'],
      ['Poi', 'poisoner'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
      ['C', 'chef'],
      ['D', 'sage'],
    ]);
    t.clock('night').run('Poi', 'poison', [poisoned ? 'Sca' : 'D']);
    return t.clock('day').execute('Imp');
  };
  let t = play(false);
  expect(t.character('Sca')).toBe('imp');
  expect(t.state('Sca', 'imp')).toBe('functional');
  // She is told in the same tick; her place on the sheet is only a reminder of it.
  expect(t.log).toContain('Told which Demon they now are');
  expect(t.world.over).toBe(null);
  t = play(true);
  expect(t.character('Sca')).toBe('scarletwoman');
  t.clock('dusk', 'night');
  expect(t.character('Sca')).toBe('scarletwoman');
  expect(t.world.over).toBe('good');
});

test('29: a Shabaloth chooses the Gambler, then the Goon: the Gambler dies and the Goon does not', () => {
  const made = () =>
    secondNight(
      new Table([
        ['Sha', 'shabaloth'],
        ['Gam', 'gambler'],
        ['Goo', 'goon'],
        ['A', 'washerwoman'],
        ['B', 'empath'],
      ]).usually('Gam', 'guess', ['A', { character: 'washerwoman' }]),
    );
  // One call, two choices, each a step judged when it is taken (P13).
  let t = made();
  t.run('Sha', 'kill', ['Gam', 'Goo']);
  expect([t.alive('Gam'), t.alive('Goo')]).toEqual([false, true]);
  expect(t.droisoned('Sha')).toBe(true);
  // The other way round, each choice still judged as it is made: neither dies.
  t = made();
  t.run('Sha', 'kill', ['Goo', 'Gam']);
  expect([t.alive('Goo'), t.alive('Gam')]).toEqual([true, true]);
});

test('31: a Bounty Hunter poisoned when their player died works again when called that night', () => {
  const t = new Table([
    ['Bou', 'bountyhunter'],
    ['Evi', 'baron'],
    ['Poi', 'poisoner'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
  ]);
  t.clock('night').run('Poi', 'poison', ['Bou']).run('Bou', 'known', ['Evi']).clock('day').execute('Evi');
  expect(t.state('Bou')).toBe('dormant');
  t.clock('dusk', 'night');
  expect(t.state('Bou')).toBe('functional');
});
waits('31: the Bounty Hunter is told a new evil player: a telling, which the engine does not keep');

test('32: a Moonchild who chose while poisoned kills that night, sober; and the other way round does not', () => {
  const play = (poisonedBy: 'day' | 'night') => {
    const t = new Table([
      ['Moo', 'moonchild'],
      ['Che', 'chef'],
      ['Poi', 'poisoner'],
      ['Imp', 'imp'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ])
      .usually('Poi', 'poison', ['A'])
      .usually('Imp', 'kill', ['B']);
    t.clock('night');
    if (poisonedBy === 'day') t.run('Poi', 'poison', ['Moo']);
    t.clock('day').execute('Moo').run('Moo', 'choose', ['Che']);
    expect(t.alive('Che')).toBe(true);
    t.clock('dusk', 'night');
    if (poisonedBy === 'night') t.run('Poi', 'poison', ['Moo']);
    return t.run('Moo', 'kill');
  };
  expect(play('day').alive('Che')).toBe(false);
  expect(play('night').alive('Che')).toBe(true);
});

test('35: the Assassin chooses the Goon: the Goon dies and turns evil; an Assassin already drunk kills nobody', () => {
  const made = () =>
    secondNight(
      new Table([
        ['Ass', 'assassin'],
        ['Goo', 'goon'],
        ['Poi', 'poisoner'],
        ['Imp', 'imp'],
        ['A', 'washerwoman'],
        ['B', 'empath'],
      ])
        .usually('Poi', 'poison', ['A'])
        .usually('Imp', 'kill', ['B']),
    );
  let t = made();
  t.run('Ass', 'kill', ['Goo']);
  expect(t.alive('Goo')).toBe(false);
  expect(t.alignment('Goo')).toBe('evil');
  expect(t.instance(t.ability('Ass')).spentParts).toEqual(['kill']);
  t = made();
  t.run('Poi', 'poison', ['Ass']).run('Ass', 'kill', ['Goo']);
  expect(t.alive('Goo')).toBe(true);
  expect(t.alignment('Goo')).toBe('evil');
  expect(t.instance(t.ability('Ass')).spentParts).toEqual(['kill']);
});

/** Proposition 40: six alive, the Imp chooses themself. */
const selfKill = (seats: [string, string][]) => {
  const t = new Table([
    ['Imp', 'imp'],
    ['Sca', 'scarletwoman'],
    ['Bar', 'baron'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
    ...seats,
  ]);
  if (seats.some(([name]) => name === 'Poi')) t.usually('Poi', 'poison', ['A']);
  return secondNight(t);
};

test('40: the Imp kills themself: a sober Scarlet Woman is the new Imp, a poisoned one a Minion like any other', () => {
  let t = selfKill([['C', 'chef']]);
  t.run('Imp', 'kill', ['Imp'], { 'Imp/pass': ['Sca'] });
  expect(t.alive('Imp')).toBe(false);
  expect([t.character('Sca'), t.character('Bar')]).toEqual(['imp', 'baron']);
  expect(t.world.players.filter((p) => p.alive && p.character === 'imp')).toHaveLength(1);
  for (const heir of ['Bar', 'Sca']) {
    t = selfKill([['Poi', 'poisoner']]);
    t.run('Poi', 'poison', ['Sca']).run('Imp', 'kill', ['Imp'], { 'Imp/pass': [heir] });
    expect(t.world.players.filter((p) => p.alive && p.character === 'imp').map((p) => p.name)).toEqual([heir]);
  }
});
test("40: with a sober Scarlet Woman the Storyteller's choice of Minion agrees with hers, whatever is said", () => {
  for (const said of [{ 'Imp/pass': ['Bar'] }, {}] as Record<string, string[]>[]) {
    const t = selfKill([['C', 'chef']]);
    t.run('Imp', 'kill', ['Imp'], said);
    expect([t.character('Sca'), t.character('Bar')]).toEqual(['imp', 'baron']);
    expect(t.world.players.filter((p) => p.alive && p.character === 'imp')).toHaveLength(1);
    expect(t.holds('Sca')).toEqual(['imp']);
    expect(open(t)).toEqual([]);
  }
});

test.section('The day');

test('23: a dead player is executed: no death by execution is of today', () => {
  const t = new Table([
    ['Q', 'washerwoman'],
    ['Und', 'undertaker'],
    ['Can', 'cannibal'],
    ['Imp', 'imp'],
    ['A', 'empath'],
  ]);
  t.clock('night').play({ type: 'kill', player: t.id('Q') });
  // Anyone may be nominated, dead or not. Five register as alive: three votes put Q on the block.
  t.clock('day').nominate('A', 'Q').vote('A', 'Und', 'Can');
  expect(onBlock(t.world)?.whom).toBe(t.id('Q'));
  t.execute();
  expect(t.recorded('executed').map((e) => [e.who, e.by, e.day])).toEqual([[t.id('Q'), t.id('A'), true]]);
  expect(t.recorded('died').map((e) => e.cause.by)).toEqual(['outside']);
  // Nothing is gained: the Cannibal's grant reads the last death by execution, and there is none.
  expect(t.holds('Can')).toEqual(['cannibal']);
  expect(t.droisoned('Can')).toBe(false);
  // The day's execution is used up.
  expect(t.refusal(() => t.execute('A'))).toContain('already happened');
  expect(t.alive('A')).toBe(true);
  expect(t.refusal(() => t.nominate('Und', 'Imp'))).toContain('Nominations have closed');
});
waits('23: the Undertaker is told nothing: a telling, which the engine does not keep');

test('22: a Minion nominated today, whatever that player is by the time the Town Crier is called', () => {
  const t = new Table([
    ['Cri', 'towncrier'],
    ['Pit', 'pithag'],
    ['Poi', 'poisoner'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ])
    .usually('Poi', 'poison', ['B'])
    .usually('Pit', 'change', ['A', { character: 'washerwoman' }])
    .usually('Imp', 'kill', ['B']);
  t.clock('night', 'day');
  expect(t.reads('Cri', MINION_NOMINATED)).toBe(false);
  t.nominate('A', 'B').vote().nominate('Poi', 'A').vote();
  t.clock('dusk', 'night').run('Pit', 'change', ['Poi', { character: 'mayor' }]);
  expect(t.character('Poi')).toBe('mayor');
  expect(t.reads('Cri', MINION_NOMINATED)).toBe(true);
  // The next day's record is its own.
  t.clock('day', 'dusk', 'night');
  expect(t.reads('Cri', MINION_NOMINATED)).toBe(false);
});

/** Proposition 24: R is on the block when the Washerwoman nominates the Virgin. */
const virginDay = (poisoned: boolean) => {
  const t = new Table([
    ['Vir', 'virgin'],
    ['Was', 'washerwoman'],
    ['R', 'empath'],
    ['Poi', 'poisoner'],
    ['Imp', 'imp'],
    ['A', 'chef'],
    ['B', 'sage'],
  ]).usually('Poi', 'poison', ['A']);
  t.clock('night');
  if (poisoned) t.run('Poi', 'poison', ['Vir']);
  t.clock('day').nominate('A', 'R').vote('A', 'B', 'Was', 'Vir');
  expect(onBlock(t.world)?.whom).toBe(t.id('R'));
  return t.nominate('Was', 'Vir');
};

test("24: a Townsfolk nominates the Virgin: that execution is the day's, and whoever was on the block lives", () => {
  const t = virginDay(false);
  expect([t.alive('Was'), t.alive('R')]).toEqual([false, true]);
  expect(t.recorded('executed').map((e) => [e.who, e.day])).toEqual([[t.id('Was'), true]]);
  expect(t.recorded('died').map((e) => [e.who, e.cause.by])).toEqual([[t.id('Was'), 'execution']]);
  expect(openNomination(t.world)).toBe(null);
  expect(t.refusal(() => t.execute())).toContain('already happened');
  expect(t.alive('R')).toBe(true);
  expect(t.refusal(() => t.nominate('B', 'Imp'))).toContain('Nominations have closed');
});

test('24: poisoned, the Virgin does nothing and is used up, and the vote on her goes on', () => {
  const t = virginDay(true);
  expect(t.alive('Was')).toBe(true);
  expect(t.instance(t.ability('Vir')).spentParts).toEqual(['nominated']);
  expect(t.recorded('executed')).toEqual([]);
  expect(openNomination(t.world)?.whom).toBe(t.id('Vir'));
  t.vote('A');
  expect(t.recorded('closed').map((e) => [e.whom, e.tally])).toEqual([
    [t.id('R'), 4],
    [t.id('Vir'), 1],
  ]);
  expect(onBlock(t.world)?.whom).toBe(t.id('R'));
});

test('30: three votes come to 3 + 1 − 1 = 3 of 4 needed; with the Bureaucrat poisoned, to 1', () => {
  const play = (poisoned: boolean) => {
    const t = new Table([
      ['Bur', 'bureaucrat'],
      ['Thi', 'thief'],
      ['Ann', 'washerwoman'],
      ['Bo', 'empath'],
      ['Cy', 'chef'],
      ['Imp', 'imp'],
      ['Poi', 'poisoner'],
    ]);
    t.clock('night').run('Bur', 'vote', ['Ann']).run('Thi', 'vote', ['Bo']);
    t.run('Poi', 'poison', [poisoned ? 'Bur' : 'Imp']);
    t.clock('day').nominate('Cy', 'Imp').vote('Ann', 'Bo', 'Cy');
    const [closed] = t.recorded('closed');
    return { t, tally: closed!.tally, threshold: closed!.threshold };
  };
  const sober = play(false);
  expect(sober.t.forces('voteWeight')).toEqual(['bureaucrat>Ann', 'thief>Bo']);
  expect(sober.tally).toBe(3);
  const poisoned = play(true);
  expect(poisoned.t.forces('voteWeight')).toEqual(['thief>Bo']);
  expect(poisoned.tally).toBe(1);
  expect([sober.threshold, poisoned.threshold]).toEqual([4, 4]);
  expect([onBlock(sober.t.world), onBlock(poisoned.t.world)]).toEqual([null, null]);
});

test('33: a Princess drunk by day and sober at night stops the Demon; sober by day and drunk at night, does not', () => {
  const play = (drunk: 'day' | 'night') => {
    const t = new Table([
      ['Pri', 'princess'],
      ['Pre', 'preacher'],
      ['Emp', 'empath'],
      ['Imp', 'imp'],
      ['Poi', 'poisoner'],
      ['A', 'washerwoman'],
      ['B', 'chef'],
    ])
      .usually('Pre', 'preach', ['A'])
      .usually('Poi', 'poison', ['A']);
    t.clock('night');
    if (drunk === 'day') t.run('Poi', 'poison', ['Pri']);
    t.clock('day');
    expect(t.droisoned('Pri')).toBe(drunk === 'day');
    t.nominate('Pri', 'Pre').vote('Pri', 'A', 'B', 'Emp').execute();
    expect(t.alive('Pre')).toBe(false);
    t.clock('dusk', 'night');
    if (drunk === 'night') t.run('Poi', 'poison', ['Pri']);
    // The nomination and the execution are facts of the day; the stopping is a call at night (P12).
    return t.run('Pri', 'peace').run('Imp', 'kill', ['Emp']);
  };
  let t = play('day');
  expect(t.alive('Emp')).toBe(true);
  expect(t.recorded('survived').map((e) => e.who)).toEqual([t.id('Emp')]);
  t = play('night');
  expect(t.alive('Emp')).toBe(false);
});

test('33: it is her first day only, and only if the player she nominated was executed', () => {
  const t = new Table([
    ['Pri', 'princess'],
    ['Pre', 'preacher'],
    ['Emp', 'empath'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'chef'],
    ['C', 'sage'],
  ]).usually('Pre', 'preach', ['B']);
  // Day 1: she nominates, and nobody is executed. She has no place that night (P2).
  t.clock('night', 'day').nominate('Pri', 'Pre').vote('Pri');
  t.clock('dusk', 'night');
  expect(t.refusal(() => t.run('Pri', 'peace'))).toContain('is not called tonight');
  t.run('Imp', 'kill', ['A']);
  expect(t.alive('A')).toBe(false);
  // Day 2: her nominee is executed, but it is not her first day.
  t.clock('day').nominate('Pri', 'Pre').vote('Pri', 'B', 'C', 'Emp').execute();
  expect(t.alive('Pre')).toBe(false);
  t.clock('dusk', 'night');
  expect(t.refusal(() => t.run('Pri', 'peace'))).toContain('is not called tonight');
  t.run('Imp', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
});

test('38: a cursed Townsfolk nominates the Virgin: dies of the curse, then is executed dead', () => {
  const t = new Table([
    ['Wit', 'witch'],
    ['Was', 'washerwoman'],
    ['Vir', 'virgin'],
    ['Und', 'undertaker'],
    ['Imp', 'imp'],
    ['A', 'empath'],
  ]);
  t.clock('night').run('Wit', 'curse', ['Was']).clock('day').nominate('Was', 'Vir');
  expect(t.alive('Was')).toBe(false);
  expect(t.recorded('nominated').map((e) => [e.by, e.whom])).toEqual([[t.id('Was'), t.id('Vir')]]);
  // The curse is of the day; the execution is the last thing of it, and kills nobody.
  expect(t.recorded('died').map((e) => [e.who, e.cause.by])).toEqual([[t.id('Was'), 'ability']]);
  expect(t.recorded('executed').map((e) => [e.who, e.day])).toEqual([[t.id('Was'), true]]);
  const died = t.recorded('died')[0]!,
    executed = t.recorded('executed')[0]!;
  expect(t.world.record.indexOf(died)).toBeLessThan(t.world.record.indexOf(executed));
  expect(happened(t.world, 'today').some((e) => e.event === 'died' && e.cause.by === 'execution')).toBe(false);
  expect(t.refusal(() => t.nominate('A', 'Imp'))).toContain('Nominations have closed');
});

test('39: a cursed Golem nominates the Witch: both die, each judged before the nomination', () => {
  const t = new Table([
    ['Gol', 'golem'],
    ['Wit', 'witch'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
  ]);
  t.clock('night').run('Wit', 'curse', ['Gol']).clock('day').nominate('Gol', 'Wit');
  expect([t.alive('Gol'), t.alive('Wit')]).toEqual([false, false]);
  expect(
    t
      .recorded('died')
      .map((e) => e.who)
      .sort(),
  ).toEqual([t.id('Gol'), t.id('Wit')].sort());
  expect(t.recorded('nominated')).toHaveLength(1);
  expect(t.world.players.filter((p) => p.alive)).toHaveLength(2);
  expect(t.world.rounds).toBe(2);
});

test("45: the Philosopher with the Mutant's ability is executed, and the real Mutant is sober from that tick", () => {
  const t = new Table([
    ['Phi', 'philosopher'],
    ['Mut', 'mutant'],
    ['Und', 'undertaker'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
  ]);
  t.clock('night').run('Phi', 'choose', [{ character: 'mutant' }]);
  expect(t.state('Mut')).toBe('dormant');
  t.clock('day').execute('Phi');
  expect(t.alive('Phi')).toBe(false);
  expect(t.droisoned('Mut')).toBe(false);
  expect(t.state('Mut')).toBe('functional');
});
test("45: the Mutant may then be executed, at once or that night, and it is nobody's day's execution", () => {
  const play = (when: 'boundary' | 'night') => {
    const t = new Table([
      ['Phi', 'philosopher'],
      ['Mut', 'mutant'],
      ['Und', 'undertaker'],
      ['Imp', 'imp'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ]).usually('Imp', 'kill', ['A']);
    t.clock('night')
      .run('Phi', 'choose', [{ character: 'mutant' }])
      .clock('day');
    // Drunk, the Mutant's ability lets nobody be executed, however mad they are.
    t.run('Mut', 'mad', [], { 'Mut/mad/either': 0 });
    expect(t.alive('Mut')).toBe(true);
    expect(t.recorded('executed')).toEqual([]);
    t.execute('Phi');
    expect([t.alive('Phi'), t.state('Mut')]).toEqual([false, 'functional']);
    if (when === 'night') t.clock('dusk', 'night');
    return t;
  };
  for (const when of ['boundary', 'night'] as const) {
    const t = play(when).run('Mut', 'mad', [], { 'Mut/mad/either': 1 });
    expect(t.alive('Mut')).toBe(false);
    expect(t.recorded('executed').map((e) => [e.who, e.day, e.clock.phase])).toEqual([
      [t.id('Phi'), true, 'day'],
      [t.id('Mut'), false, when === 'night' ? 'night' : 'day'],
    ]);
    // Both deaths by execution are of the day just ended, for whoever reads it (D0): the Undertaker is shown one.
    if (when === 'boundary') t.clock('dusk', 'night');
    expect(
      happened(t.world, 'today')
        .filter((e) => e.event === 'died' && e.cause.by === 'execution')
        .map((e) => e.event === 'died' && e.who),
    ).toEqual([t.id('Phi'), t.id('Mut')]);
    // The next day's execution is unused.
    t.clock('day');
    expect(dayExecution(t.world)).toBe(undefined);
  }
  // As the day's execution it cannot be made: the day has had its own.
  const t = play('boundary').run('Mut', 'mad', [], { 'Mut/mad/either': 0 });
  expect(t.alive('Mut')).toBe(true);
});

test('46: the Butcher nominates after the execution: three of six is enough, and the Sage is executed', () => {
  const t = new Table([
    ['But', 'butcher'],
    ['Wit', 'witch'],
    ['Sag', 'sage'],
    ['Und', 'undertaker'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ]).usually('Wit', 'curse', ['Und']);
  t.clock('night', 'day').nominate('But', 'Sag').vote('But');
  t.nominate('A', 'Wit').vote('A', 'B', 'Sag', 'Und', 'But').execute();
  expect(t.alive('Wit')).toBe(false);
  // Nominations have closed for everyone else, and the Butcher's limits of the day do not bind this one (D4c).
  expect(t.refusal(() => t.nominate('A', 'Imp'))).toContain('Nominations have closed');
  expect(t.recorded('nominated')).toHaveLength(2);
  t.nominate('But', 'Sag');
  expect(t.recorded('nominated').at(-1)).toMatchObject({ by: t.id('But'), whom: t.id('Sag'), again: true });
  t.vote('A', 'B', 'Und');
  expect(t.recorded('closed').at(-1)).toMatchObject({ tally: 3, threshold: 3 });
  expect(t.alive('Sag')).toBe(false);
  expect(t.recorded('executed').map((e) => [e.who, e.day])).toEqual([
    [t.id('Wit'), true],
    [t.id('Sag'), false],
  ]);
  expect(t.recorded('died').map((e) => [e.who, e.cause.by])).toEqual([
    [t.id('Wit'), 'execution'],
    [t.id('Sag'), 'execution'],
  ]);
  // No further nomination follows.
  expect(t.refusal(() => t.nominate('But', 'A'))).toContain('Nominations have closed');
  expect(t.recorded('nominated')).toHaveLength(3);
});

test.section('Protection and replacement');

test("26: the Devil's Advocate's player is executed and lives; with the Devil's Advocate poisoned, dies", () => {
  const play = (poisoned: boolean) => {
    const t = new Table([
      ['Dev', 'devilsadvocate'],
      ['Imp', 'imp'],
      ['Und', 'undertaker'],
      ['Poi', 'poisoner'],
      ['A', 'washerwoman'],
    ]);
    t.clock('night').run('Poi', 'poison', [poisoned ? 'Dev' : 'A']);
    return t.run('Dev', 'protect', ['Imp']).clock('day').execute('Imp');
  };
  let t = play(false);
  expect(t.alive('Imp')).toBe(true);
  expect(t.log).toContain('protected');
  expect(t.recorded('died')).toEqual([]);
  // The execution happened, and is the day's: nobody died by it, and there is no second.
  expect(t.recorded('executed').map((e) => [e.who, e.day])).toEqual([[t.id('Imp'), true]]);
  expect(t.recorded('survived').map((e) => [e.who, e.cause.by])).toEqual([[t.id('Imp'), 'execution']]);
  expect(t.refusal(() => t.execute('A'))).toContain('already happened');
  expect(t.alive('A')).toBe(true);
  t = play(true);
  expect(t.alive('Imp')).toBe(false);
  expect(t.recorded('died').map((e) => e.cause.by)).toEqual(['execution']);
});

test("28: the Monk stops the first attack before the Fool's ability has anything to do", () => {
  const t = secondNight(
    new Table([
      ['Foo', 'fool'],
      ['Mon', 'monk'],
      ['Imp', 'imp'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ]),
  );
  t.run('Mon', 'protect', ['Foo']).run('Imp', 'kill', ['Foo']);
  expect(t.alive('Foo')).toBe(true);
  expect(t.log).toContain('protected');
  expect(t.instance(t.ability('Foo')).spentParts ?? []).toEqual([]);
});
test("28: unprotected the next night, the Fool's escape answers and is spent", () => {
  const t = secondNight(
    new Table([
      ['Foo', 'fool'],
      ['Mon', 'monk'],
      ['Imp', 'imp'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
    ]),
  );
  t.run('Mon', 'protect', ['Foo']).run('Imp', 'kill', ['Foo']);
  t.clock('day', 'dusk', 'night').run('Mon', 'protect', ['A']).run('Imp', 'kill', ['Foo']);
  expect(t.alive('Foo')).toBe(true);
  expect(t.instance(t.ability('Foo')).spentParts).toEqual(['escape']);
  expect(t.recorded('survived').map((e) => e.who)).toEqual([t.id('Foo'), t.id('Foo')]);
  // The third time there is nothing left to answer.
  t.clock('day', 'dusk', 'night').run('Mon', 'protect', ['A']).run('Imp', 'kill', ['Foo']);
  expect(t.alive('Foo')).toBe(false);
});

test("27: the Imp attacks the Mayor and the kill goes to the Soldier: it is still the Imp's, and nobody dies", () => {
  const made = () =>
    secondNight(
      new Table([
        ['Imp', 'imp'],
        ['May', 'mayor'],
        ['Sol', 'soldier'],
        ['A', 'washerwoman'],
        ['B', 'empath'],
      ]),
    );
  let t = made().run('Imp', 'kill', ['May'], { 'May/bounce': ['Sol'] });
  expect(t.world.players.every((p) => p.alive)).toBe(true);
  expect(t.recorded('died')).toEqual([]);
  expect(t.recorded('survived').map((e) => [e.who, e.cause.by])).toEqual([
    [t.id('May'), 'ability'],
    [t.id('Sol'), 'ability'],
  ]);
  expect(t.recorded('survived').every((e) => e.cause.by === 'ability' && e.cause.instance === t.ability('Imp'))).toBe(
    true,
  );
  // Sent to anyone else, the kill kills; and the Storyteller need not use the ability at all.
  t = made().run('Imp', 'kill', ['May'], { 'May/bounce': ['A'] });
  expect([t.alive('May'), t.alive('A')]).toEqual([true, false]);
  t = made().run('Imp', 'kill', ['May']);
  expect(t.alive('May')).toBe(false);
});

test("36: a Zombuul with the Fool's ability: it depends which answers", () => {
  const made = () => {
    const t = new Table([
      ['Bof', 'boffin'],
      ['Zom', 'zombuul'],
      ['A', 'washerwoman'],
      ['B', 'empath'],
      ['C', 'chef'],
      ['D', 'sage'],
    ]).usually('Zom', 'kill', ['A']);
    return t.run('Bof', 'grant', [{ character: 'fool' }]).clock('night', 'day');
  };
  const spent = (t: Table, character: string) => t.instance(t.ability('Zom', character)).spentParts ?? [];
  const nextDay = (t: Table) => t.clock('dusk', 'night', 'day');
  // The Fool's ability answers first: two escapes, and a death the third time.
  let t = made().execute('Zom', { 'Zom/answers': 1 });
  expect([t.alive('Zom'), spent(t, 'fool'), spent(t, 'zombuul')]).toEqual([true, ['escape'], []]);
  expect(registersAlive(t.world, reading(t.world), t.id('Zom'))).toBe(true);
  nextDay(t).execute('Zom');
  expect([t.alive('Zom'), spent(t, 'zombuul')]).toEqual([true, ['escape']]);
  expect(registersAlive(t.world, reading(t.world), t.id('Zom'))).toBe(false);
  nextDay(t).execute('Zom');
  expect(t.alive('Zom')).toBe(false);
  // The Zombuul's answers first: the player registers as dead, the Fool's ability takes that for a death, and there is one.
  t = made().execute('Zom', { 'Zom/answers': 0 });
  expect([t.alive('Zom'), spent(t, 'fool'), spent(t, 'zombuul')]).toEqual([true, ['escape'], ['escape']]);
  nextDay(t).execute('Zom');
  expect(t.alive('Zom')).toBe(false);
});

test('44: a Fool cursed twice nominates: two kills arrive, the escape answers one, and the Fool dies', () => {
  const t = new Table([
    ['Wit', 'witch'],
    ['Alc', 'alchemist'],
    ['Foo', 'fool'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ]);
  t.run('Alc', 'grant', [{ character: 'witch' }]);
  // The two Witch abilities share a place: they curse in one tick (S1).
  t.clock('night').together([
    ['Wit', 'curse', ['Foo']],
    ['Alc', 'curse', ['Foo'], 'witch'],
  ]);
  t.clock('day').nominate('Foo', 'A');
  expect(t.recorded('nominated')).toHaveLength(1);
  expect(t.alive('Foo')).toBe(false);
  expect(t.instance(t.ability('Foo')).spentParts).toEqual(['escape']);
  expect(t.recorded('survived').map((e) => e.who)).toEqual([t.id('Foo')]);
  expect(t.recorded('died').map((e) => e.who)).toEqual([t.id('Foo')]);
  // One curse alone is one kill, which the escape answers.
  const one = new Table([
    ['Wit', 'witch'],
    ['Foo', 'fool'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ]);
  one.clock('night').run('Wit', 'curse', ['Foo']).clock('day').nominate('Foo', 'A');
  expect(one.alive('Foo')).toBe(true);
});

test.section('Registration');

/** Propositions 25 and 34: a Spy, a Virgin and a Town Crier. */
const spyTable = () =>
  new Table([
    ['Spy', 'spy'],
    ['Vir', 'virgin'],
    ['Cri', 'towncrier'],
    ['Poi', 'poisoner'],
    ['Imp', 'imp'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
  ])
    .usually('Poi', 'poison', ['A'])
    .usually('Imp', 'kill', ['B']);

test('25: a Spy nominates the Virgin: each ability asks its own question, and the Storyteller answers each', () => {
  for (const toVirgin of [0, 1]) {
    const t = spyTable().clock('night', 'day');
    expect(t.forces('mayRegister')).toEqual(['spy>Spy']);
    t.nominate('Spy', 'Vir', { 'Vir/nominated/registers/Spy': toVirgin });
    // A Townsfolk to the Virgin, the Spy is the day's execution; a Minion to her, nothing follows.
    expect(t.alive('Spy')).toBe(toVirgin === 0);
    expect(t.recorded('executed').map((e) => e.who)).toEqual(toVirgin === 1 ? [t.id('Spy')] : []);
    expect(t.world.asked.map((ask) => [ask.part, ask.open, ask.options?.length])).toEqual([['nominated', false, 2]]);
    // Independently, the Town Crier may be told yes or no.
    t.clock('dusk', 'night');
    expect([t.reads('Cri', MINION_NOMINATED), t.reads('Cri', MINION_NOMINATED, true)]).toEqual([true, false]);
  }
  // Left unsaid, the Spy registers as they are, and the choice is asked for.
  const t = spyTable().clock('night', 'day').nominate('Spy', 'Vir');
  expect(t.alive('Spy')).toBe(true);
  expect(open(t)).toEqual(['nominated']);
});

test('25: poisoned, the Spy registers truly to both', () => {
  const t = spyTable().clock('night').run('Poi', 'poison', ['Spy']).clock('day');
  expect(t.forces('mayRegister')).toEqual([]);
  t.nominate('Spy', 'Vir', { 'Vir/nominated/registers/Spy': 1 });
  expect(t.alive('Spy')).toBe(true);
  expect(t.recorded('executed')).toEqual([]);
  expect(t.world.asked).toEqual([]);
  t.vote().clock('dusk', 'night');
  expect([t.reads('Cri', MINION_NOMINATED), t.reads('Cri', MINION_NOMINATED, true)]).toEqual([true, true]);
});

test('34: the Town Crier is told how the Spy appeared when the Spy nominated, whatever has happened since', () => {
  // Sober then: yes or no, as the Storyteller chooses, and poison that night changes nothing.
  let t = spyTable().clock('night', 'day').nominate('Spy', 'A').vote();
  t.clock('dusk', 'night').run('Poi', 'poison', ['Spy']);
  expect(t.forces('mayRegister')).toEqual([]);
  expect([t.reads('Cri', MINION_NOMINATED), t.reads('Cri', MINION_NOMINATED, true)]).toEqual([true, false]);
  // Poisoned then: a Minion to it, and sobering changes nothing.
  t = spyTable().clock('night').run('Poi', 'poison', ['Spy']).clock('day').nominate('Spy', 'A').vote();
  t.clock('dusk', 'night');
  expect(t.forces('mayRegister')).toEqual(['spy>Spy']);
  expect([t.reads('Cri', MINION_NOMINATED), t.reads('Cri', MINION_NOMINATED, true)]).toEqual([true, true]);
});

test('37: the Zombuul seems to die and the Scarlet Woman takes it for a death: two living Zombuuls', () => {
  const t = new Table([
    ['Zom', 'zombuul'],
    ['Sca', 'scarletwoman'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
    ['C', 'chef'],
    ['D', 'sage'],
    ['E', 'soldier'],
  ]);
  t.clock('night', 'day').execute('Zom');
  expect(t.alive('Zom')).toBe(true);
  expect(t.recorded('survived').map((e) => [e.who, e.cause.by, e.seems])).toEqual([[t.id('Zom'), 'execution', true]]);
  expect(t.recorded('died')).toEqual([]);
  expect(registersAlive(t.world, reading(t.world), t.id('Zom'))).toBe(false);
  expect(t.character('Sca')).toBe('zombuul');
  expect(t.world.players.filter((p) => p.alive && p.character === 'zombuul').map((p) => p.name)).toEqual([
    'Zom',
    'Sca',
  ]);
  // She is told in that tick; the game goes on.
  expect(t.log).toContain('Told which Demon they now are');
  expect(t.world.over).toBe(null);
});
