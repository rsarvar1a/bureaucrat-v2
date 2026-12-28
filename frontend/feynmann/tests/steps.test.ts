import { expect } from 'bun:test';
import { Table } from './clocktower';
import { props } from './kernel';

const test = props('steps', 'Propositions', 'Steps');

// Propositions 47 to 53 of the formal theory (docs/causal/propositions/steps): what happens inside
// one step, in rounds, and what is read only where the step comes to rest.

test('47: the Demon kills the Tea Lady, who is the grandchild: the Grandmother dies', () => {
  const t = new Table([
    ['Imp', 'imp'],
    ['Gra', 'grandmother'],
    ['Tea', 'tealady'],
    ['Was', 'washerwoman'],
  ]);
  t.clock('night').run('Gra', 'grandchild', ['Tea']);
  // Before the step the Tea Lady protects both her neighbours.
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Gra']);
  expect(t.alive('Gra')).toBe(true);
  expect(t.log).toContain('protected');
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Tea']);
  expect(t.alive('Tea')).toBe(false);
  // Round 2 is judged on a copy in which the Tea Lady is dead and protects nobody.
  expect(t.alive('Gra')).toBe(false);
  expect(t.world.rounds).toBe(2);
  expect(t.world.record.filter((e) => e.event === 'died').map((e) => e.who)).toEqual([t.id('Tea'), t.id('Gra')]);
});

test('48: a death that turns protection on: the Grandmother survives', () => {
  const t = new Table([
    ['Imp', 'imp'],
    ['Gra', 'grandmother'],
    ['Tea', 'tealady'],
    ['Was', 'washerwoman'],
    ['Phi', 'philosopher'],
  ]);
  // The Philosopher's place is before the Grandmother's.
  t.clock('night').run('Phi', 'choose', [{ character: 'tealady' }], {}, 'philosopher');
  t.run('Gra', 'grandchild', ['Phi']);
  expect(t.droisoned('Tea')).toBe(true);
  expect(t.functional('Phi', 'tealady')).toBe(true);
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Phi']);
  expect(t.alive('Phi')).toBe(false);
  // The Philosopher's death sobers the Tea Lady before the Grandmother's death is resolved.
  expect(t.droisoned('Tea')).toBe(false);
  expect(t.alive('Gra')).toBe(true);
  expect(t.log).toContain('protected');
});

const lleechTable = (extra: [string, string][]) => {
  const t = new Table([
    ['Lle', 'lleech'],
    ['Poi', 'poisoner'],
    ['Sca', 'scarletwoman'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
    ...extra,
  ]);
  // The host is chosen as the Lleech is made (R67): the Poisoner is poisoned before their place, and poisons nobody.
  t.run('Lle', 'host', ['Poi']).clock('night').run('Poi', 'poison', ['A']).clock('day');
  return t;
};

test('49: the Lleech host is executed with five alive: no Scarlet Woman catches', () => {
  const t = lleechTable([]);
  expect(t.droisoned('Poi')).toBe(true);
  t.execute('Poi');
  expect(t.alive('Lle')).toBe(false);
  expect(t.log).toContain('standing clause');
  // She is judged on the copy of the round the Lleech dies in: four alive.
  expect(t.character('Sca')).toBe('scarletwoman');
  expect(t.world.over).toBe('good');
});

test('49: with six alive before the host dies, she becomes the Lleech', () => {
  const t = lleechTable([['C', 'washerwoman']]);
  t.execute('Poi');
  expect(t.alive('Lle')).toBe(false);
  expect(t.character('Sca')).toBe('lleech');
  expect(t.world.over).toBe(null);
  // The new Lleech still has a host to choose.
  expect(t.world.asked.filter((ask) => ask.open).map((ask) => ask.part)).toEqual(['host']);
});

test('50: the Sweetheart cannot save the Grandmother', () => {
  const t = new Table([
    ['Imp', 'imp'],
    ['Swe', 'sweetheart'],
    ['Gra', 'grandmother'],
    ['Was', 'washerwoman'],
  ]);
  t.clock('night').run('Gra', 'grandchild', ['Swe']);
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Swe'], { 'Swe/death': ['Gra'] });
  // Both abilities answer the one death, each judged before it: neither sees the other (P14).
  expect(t.alive('Gra')).toBe(false);
  expect(t.droisoned('Gra')).toBe(true);
  expect(t.world.rounds).toBe(2);
});

test('50: with no answer the Storyteller is asked, and nobody is drunk yet', () => {
  const t = new Table([
    ['Imp', 'imp'],
    ['Swe', 'sweetheart'],
    ['Was', 'washerwoman'],
    ['Emp', 'empath'],
  ]);
  t.clock('night', 'day', 'dusk', 'night').run('Imp', 'kill', ['Swe']);
  expect(t.world.asked).toEqual([
    { key: t.ability('Swe') + '/death', instance: t.ability('Swe'), part: 'death', open: true, halts: true },
  ]);
  expect(t.droisoned('Emp')).toBe(false);
});

test('51: the Pukka kills a poisoned Sage, whose ability is judged poisoned', () => {
  const t = new Table([
    ['Puk', 'pukka'],
    ['Sag', 'sage'],
    ['Was', 'washerwoman'],
    ['Emp', 'empath'],
  ]);
  t.clock('night').run('Puk', 'poison', ['Sag']);
  expect(t.droisoned('Sag')).toBe(true);
  expect(t.alive('Sag')).toBe(true);
  t.clock('day', 'dusk', 'night').run('Puk', 'poison', ['Was']);
  expect(t.alive('Sag')).toBe(false);
  expect(t.log).toContain("Sag's Sage ability comes up, judged before the event: not functional");
  expect(t.droisoned('Sag')).toBe(false);
  expect(t.droisoned('Was')).toBe(true);
});

test('52: the Acrobat beside the Tea Lady dies when the Sweetheart makes her drunk', () => {
  const t = new Table([
    ['Acr', 'acrobat'],
    ['Tea', 'tealady'],
    ['Goo', 'washerwoman'],
    ['Imp', 'imp'],
    ['Swe', 'sweetheart'],
  ]);
  t.clock('night', 'day', 'dusk', 'night').run('Acr', 'watch', ['Tea']);
  expect(t.alive('Acr')).toBe(true);
  t.run('Imp', 'kill', ['Swe'], { 'Swe/death': ['Tea'] });
  expect(t.droisoned('Tea')).toBe(true);
  // The clause is read at rest, where the Tea Lady protects nobody.
  expect(t.alive('Acr')).toBe(false);
  expect(t.world.rounds).toBe(3);
});

const musicTable = () => {
  const t = new Table([
    ['Lle', 'lleech'],
    ['Poi', 'poisoner'],
    ['Sca', 'scarletwoman'],
    ['Min', 'minstrel'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
    ['C', 'washerwoman'],
  ]).usually('Lle', 'kill', ['A']);
  t.run('Lle', 'host', ['Poi']).clock('night').run('Poi', 'poison', ['A']).clock('day').execute('Poi');
  return t;
};

test('53: the host is executed and the music starts: the Lleech lives through it', () => {
  const t = musicTable();
  expect(t.droisoned('Lle')).toBe(true);
  expect(t.droisoned('Min')).toBe(false);
  // The clause is not read of a Lleech that does not function (R56).
  expect(t.alive('Lle')).toBe(true);
  t.clock('dusk', 'night', 'day');
  expect(t.alive('Lle')).toBe(true);
  // (a) At dusk the music ends: the Lleech is sober with a dead host, and a sober Scarlet Woman catches.
  t.clock('dusk');
  expect(t.droisoned('Lle')).toBe(false);
  expect(t.alive('Lle')).toBe(false);
  expect(t.character('Sca')).toBe('lleech');
});

test('53: (b) executed during the music, the Lleech dies and a drunk Scarlet Woman cannot catch', () => {
  const t = musicTable();
  t.clock('dusk', 'night', 'day').execute('Lle');
  expect(t.alive('Lle')).toBe(false);
  expect(t.character('Sca')).toBe('scarletwoman');
  expect(t.world.over).toBe('good');
});

test('who has won is read afresh where each step ends', () => {
  const t = new Table([
    ['Was', 'washerwoman'],
    ['Emp', 'empath'],
    ['Sag', 'sage'],
  ]);
  expect(t.world.over).toBe(null);
  t.clock('night');
  expect(t.world.over).toBe('good');
  t.play({ type: 'addPlayer', name: 'Imp', character: 'imp' });
  expect(t.world.over).toBe(null);
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Was']);
  expect(t.world.over).toBe(null);
  t.clock('day', 'dusk', 'night').run('Imp', 'kill', ['Emp']);
  expect(t.world.over).toBe('evil');
});
