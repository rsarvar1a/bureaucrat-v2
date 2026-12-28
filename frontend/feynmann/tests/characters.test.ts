import { expect } from 'bun:test';
import { Table } from './clocktower';
import { props } from './kernel';

const test = props('characters', 'Microprops', 'Characters');

// The characters encoded after the propositions' own: each held to what its formal entry says it
// does, where that is in the vocabulary. What one is told, and what the vocabulary cannot say, is a
// note and is not tested here.

const seats = (...first: [string, string][]): [string, string][] => [
  ...first,
  ['Emp', 'empath'],
  ['Poi', 'poisoner'],
  ['Imp', 'imp'],
  ['Was', 'washerwoman'],
  ['Che', 'chef'],
];
// Where a test does not say, the Poisoner chooses themself.
const night = (...first: [string, string][]) =>
  new Table(seats(...first)).usually('Poi', 'poison', ['Poi']).clock('night');
const nextDay = (t: Table) => t.clock('day');
const nextNight = (t: Table) => t.clock('day', 'dusk', 'night');
const open = (t: Table) => t.world.asked.filter((ask) => ask.open).map((ask) => ask.part);

test.section('Townsfolk');

test('the Snake Charmer who chooses the Demon swaps with it, and the new Snake Charmer is poisoned for good', () => {
  let t = night(['Sna', 'snakecharmer']).run('Sna', 'charm', ['Imp']);
  expect([t.character('Sna'), t.alignment('Sna'), t.character('Imp'), t.alignment('Imp')]).toEqual([
    'imp',
    'evil',
    'snakecharmer',
    'good',
  ]);
  // The poison is nobody's: it outlasts the ability that made it.
  expect(t.droisoned('Imp')).toBe(true);
  nextNight(t);
  expect(t.droisoned('Imp')).toBe(true);
  // Anyone else chosen, nothing; and nothing for a poisoned Snake Charmer.
  t = night(['Sna', 'snakecharmer']).run('Sna', 'charm', ['Emp']);
  expect([t.character('Sna'), t.droisoned('Emp')]).toEqual(['snakecharmer', false]);
  t = night(['Sna', 'snakecharmer']).run('Poi', 'poison', ['Sna']).run('Sna', 'charm', ['Imp']);
  expect([t.character('Sna'), t.character('Imp')]).toEqual(['snakecharmer', 'imp']);
});

test('a Farmer who dies at night makes a Farmer of an alive good player, and one executed does not', () => {
  let t = nextNight(night(['Far', 'farmer'])).run('Imp', 'kill', ['Far'], { 'Far/death': ['Was'] });
  expect([t.alive('Far'), t.character('Was')]).toEqual([false, 'farmer']);
  t = nextDay(night(['Far', 'farmer'])).execute('Far');
  expect([t.alive('Far'), t.character('Was'), open(t)]).toEqual([false, 'washerwoman', []]);
});

test('a Banshee the Demon kills votes twice from then on, and one executed does not', () => {
  let t = nextNight(night(['Ban', 'banshee'])).run('Imp', 'kill', ['Ban']);
  expect([t.alive('Ban'), t.forces('voteWeight').length]).toEqual([false, 1]);
  nextNight(t);
  expect(t.forces('voteWeight').length).toBe(1);
  t = nextDay(night(['Ban', 'banshee'])).execute('Ban');
  expect(t.forces('voteWeight')).toEqual([]);
});

test('the Cult Leader takes the alignment of an alive neighbour, and wins for it when all good players join', () => {
  const t = new Table([
    ['Emp', 'empath'],
    ['Cul', 'cultleader'],
    ['Poi', 'poisoner'],
    ['Imp', 'imp'],
    ['Was', 'washerwoman'],
  ])
    .usually('Poi', 'poison', ['Poi'])
    .clock('night');
  t.run('Cul', 'follow', ['Poi']);
  expect(t.alignment('Cul')).toBe('evil');
  t.run('Cul', 'cult');
  expect(t.world.over).toBe('evil');
});

test('the Huntsman who chooses the Damsel makes her a Townsfolk not in play', () => {
  const t = night(['Hun', 'huntsman'], ['Dam', 'damsel']).run('Hun', 'rescue', ['Dam', { character: 'steward' }]);
  expect(t.character('Dam')).toBe('steward');
  const u = night(['Hun', 'huntsman'], ['Dam', 'damsel']).run('Hun', 'rescue', ['Emp', { character: 'steward' }]);
  expect([u.character('Emp'), u.character('Dam')]).toEqual(['empath', 'damsel']);
});

test('with an Atheist there is no Demon and nobody has won, until the Storyteller is executed', () => {
  const t = new Table([
    ['Ath', 'atheist'],
    ['Emp', 'empath'],
    ['Was', 'washerwoman'],
  ]).clock('night');
  expect(t.world.over).toBeNull();
  nextDay(t).execute('Ath');
  expect(t.world.over).toBeNull();
  t.run('Ath', 'executed');
  expect(t.world.over).toBe('good');
});

test.section('Outsiders');

test('the Ogre takes the alignment of the player chosen, even if poisoned', () => {
  const t = night(['Ogr', 'ogre']).run('Poi', 'poison', ['Ogr']).run('Ogr', 'follow', ['Imp']);
  expect([t.droisoned('Ogr'), t.alignment('Ogr')]).toEqual([true, 'evil']);
});

test('the Tinker dies when the Storyteller says so, and a guessed Damsel loses the game for her side', () => {
  const t = night(['Tin', 'tinker']).run('Tin', 'die');
  expect(t.alive('Tin')).toBe(false);
  let d = night(['Dam', 'damsel']).run('Dam', 'guessed', [], { 'Dam/guessed/either': 0 });
  expect(d.world.over).toBe('evil');
  // A guess of someone else uses the one guess up.
  d = night(['Dam', 'damsel']).run('Dam', 'guessed', [], { 'Dam/guessed/either': 1 });
  expect(d.world.over).toBeNull();
  expect(d.refusal(() => d.run('Dam', 'guessed', [], { 'Dam/guessed/either': 0 }))).toContain('already been used');
  expect(d.world.over).toBeNull();
});

test.section('Minions');

test('the Godfather kills at night only if an Outsider died that day', () => {
  // (The Imp kills the Chef each night; the Godfather's place is after it.)
  const made = () => night(['God', 'godfather'], ['Tin', 'tinker']).usually('Imp', 'kill', ['Che']);
  let t = nextDay(made()).execute('Tin').clock('dusk', 'night');
  t.run('God', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
  // No Outsider died today: the Godfather is not woken (P2).
  t = nextDay(made()).execute('Was').clock('dusk', 'night');
  expect(t.refusal(() => t.run('God', 'kill', ['Emp']))).toContain('is not called tonight');
  expect(t.alive('Emp')).toBe(true);
});

test('the Harpy marks the two, and the Storyteller may kill either or both for madness broken', () => {
  const made = () => night(['Har', 'harpy']).run('Har', 'madden', ['Emp', 'Was']);
  let t = made();
  expect(t.forces('mark').sort()).toEqual(['harpy>Emp', 'harpy>Was']);
  nextDay(t).run('Har', 'punish', [], { 'Har/punish/either': 2 });
  expect([t.alive('Emp'), t.alive('Was')]).toEqual([false, false]);
  t = nextDay(made()).run('Har', 'punish', [], { 'Har/punish/either': 1 });
  expect([t.alive('Emp'), t.alive('Was')]).toEqual([true, false]);
  // A new choice replaces the old marks.
  t = nextNight(made()).run('Har', 'madden', ['Che', 'Imp']);
  expect(t.forces('mark').sort()).toEqual(['harpy>Che', 'harpy>Imp']);
});

test('the Fearmonger wins by nominating and executing the player feared, and not when another nominates them', () => {
  const made = () => nextDay(night(['Fea', 'fearmonger']).run('Fea', 'fear', ['Emp']));
  let t = made().nominate('Fea', 'Emp').vote('Fea', 'Poi', 'Imp', 'Was').execute();
  expect([t.alive('Emp'), t.world.over]).toEqual([false, 'evil']);
  t = made().nominate('Poi', 'Emp').vote('Fea', 'Poi', 'Imp', 'Was').execute();
  expect([t.alive('Emp'), t.world.over]).toEqual([false, null]);
});

test('the Psychopath kills by day, and when executed dies only if the Storyteller does not spare them', () => {
  let t = nextDay(night(['Psy', 'psychopath'])).run('Psy', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
  t.execute('Psy', { 'Psy/roshambo/prevent': 1 });
  expect(t.alive('Psy')).toBe(true);
  t = nextDay(night(['Psy', 'psychopath'])).execute('Psy');
  expect(t.alive('Psy')).toBe(false);
});

test('on night X the Xaan poisons every Townsfolk until dusk, once', () => {
  const t = night(['Xaa', 'xaan']).run('Xaa', 'night');
  expect(['Emp', 'Was', 'Che', 'Poi', 'Imp'].map((name) => t.droisoned(name))).toEqual([
    true,
    true,
    true,
    false,
    false,
  ]);
  t.clock('day', 'dusk');
  expect(t.droisoned('Emp')).toBe(false);
});

test("a Summoner's game does not end for want of a Demon before the 3rd night, when one is made", () => {
  const made = () =>
    new Table([
      ['Sum', 'summoner'],
      ['Emp', 'empath'],
      ['Poi', 'poisoner'],
      ['Was', 'washerwoman'],
      ['Che', 'chef'],
    ])
      .usually('Poi', 'poison', ['Poi'])
      .clock('night');
  let t = made();
  expect(t.world.over).toBeNull();
  nextNight(t);
  // Not before the 3rd night: the Summoner is not woken to summon (P2).
  expect(t.refusal(() => t.run('Sum', 'summon', ['Emp', { character: 'imp' }]))).toContain('is not called tonight');
  expect([t.character('Emp'), t.world.over]).toEqual(['empath', null]);
  // The Imp's place is later the same night: the Demon made attacks.
  nextNight(t)
    .run('Sum', 'summon', ['Emp', { character: 'imp' }])
    .usually('Emp', 'kill', ['Che']);
  expect([t.character('Emp'), t.alignment('Emp'), t.world.over]).toEqual(['imp', 'evil', null]);
  nextDay(t);
  expect(t.world.over).toBeNull();
  // Poisoned on the 3rd night, the Summoner makes nobody, and good wins when the night is over.
  t = nextNight(nextNight(made()))
    .run('Poi', 'poison', ['Sum'])
    .run('Sum', 'summon', ['Emp', { character: 'imp' }]);
  expect([t.character('Emp'), t.world.over]).toEqual(['empath', null]);
  nextDay(t);
  expect(t.world.over).toBe('good');
  // Dead before then, there is nobody to make one.
  t = nextDay(made()).execute('Sum');
  expect(t.world.over).toBe('good');
});

test('a Goblin who claimed today and is executed wins for evil, and one who did not does not', () => {
  let t = nextDay(night(['Gob', 'goblin']))
    .run('Gob', 'claim')
    .execute('Gob');
  expect([t.alive('Gob'), t.world.over]).toEqual([false, 'evil']);
  t = nextDay(night(['Gob', 'goblin'])).execute('Gob');
  expect([t.alive('Gob'), t.world.over]).toEqual([false, null]);
});

test('the Vizier cannot die by day, and may execute the nominee once a good player has voted', () => {
  let t = nextDay(night(['Viz', 'vizier'])).execute('Viz');
  expect(t.alive('Viz')).toBe(true);
  t = nextDay(night(['Viz', 'vizier'])).nominate('Poi', 'Was');
  t.run('Viz', 'execute');
  expect(t.alive('Was')).toBe(true);
  t = nextDay(night(['Viz', 'vizier']))
    .nominate('Poi', 'Was')
    .vote('Emp');
  t.run('Viz', 'execute');
  expect(t.alive('Was')).toBe(false);
});

test('the Organ Grinder may be drunk until dusk by their own choice', () => {
  const t = night(['Org', 'organgrinder']).run('Org', 'drink', [], { 'Org/drink/either': 0 });
  expect(t.droisoned('Org')).toBe(true);
  t.clock('day', 'dusk');
  expect(t.droisoned('Org')).toBe(false);
});

test('good cannot win while both twins live', () => {
  const t = night(['Twi', 'eviltwin']).run('Twi', 'twin', ['Emp']);
  nextDay(t).execute('Imp');
  expect([t.alive('Imp'), t.world.over]).toEqual([false, null]);
  t.clock('dusk', 'night').play({ type: 'kill', player: t.id('Emp') });
  expect(t.world.over).toBe('good');
});

test.section('Demons');

test('the Ojo kills a player of the character chosen, or anyone the Storyteller chooses if nobody is it', () => {
  const made = () => nextNight(night(['Ojo', 'ojo']).usually('Imp', 'kill', ['Che']));
  let t = made().run('Ojo', 'kill', [{ character: 'empath' }, 'Emp']);
  expect(t.alive('Emp')).toBe(false);
  t = made().run('Ojo', 'kill', [{ character: 'steward' }, 'Was']);
  expect(t.alive('Was')).toBe(false);
});

test('the Kazali makes its Minions on the first night', () => {
  const t = new Table([
    ['Kaz', 'kazali'],
    ['Emp', 'empath'],
    ['Was', 'washerwoman'],
    ['Che', 'chef'],
    ['Ste', 'steward'],
  ])
    // The Minions it makes have their places later the same night.
    .usually('Emp', 'poison', ['Emp'])
    .usually('Was', 'curse', ['Was'])
    .clock('night');
  t.run('Kaz', 'minion', ['Emp', { character: 'poisoner' }]).run('Kaz', 'minion', ['Was', { character: 'witch' }]);
  expect([t.character('Emp'), t.alignment('Emp'), t.character('Was'), t.alignment('Was')]).toEqual([
    'poisoner',
    'evil',
    'witch',
    'evil',
  ]);
  nextNight(t).run('Kaz', 'minion', ['Che', { character: 'spy' }]);
  expect(t.character('Che')).toBe('chef');
});

test('with a Vortox, a day that ends with nobody executed gives evil the game', () => {
  const made = () =>
    new Table([
      ['Vor', 'vortox'],
      ['Emp', 'empath'],
      ['Poi', 'poisoner'],
      ['Was', 'washerwoman'],
      ['Che', 'chef'],
      ['Ste', 'steward'],
    ])
      .usually('Poi', 'poison', ['Poi'])
      .usually('Vor', 'kill', ['Ste'])
      .clock('night');
  let t = made();
  expect(t.world.over).toBeNull();
  nextDay(t).execute('Was').clock('dusk', 'night');
  expect(t.world.over).toBeNull();
  nextDay(t).clock('dusk', 'night');
  expect(t.world.over).toBe('evil');
  t = nextNight(made());
  expect(t.world.over).toBe('evil');
});

test('Legion kills by the Storyteller, and the Leviathan wins when day 5 is over', () => {
  const t = new Table([
    ['Leg', 'legion'],
    ['Emp', 'empath'],
    ['Was', 'washerwoman'],
    ['Che', 'chef'],
  ]).clock('night');
  nextNight(t).run('Leg', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
  // In a script with the Banshee and the Farmer, the Leviathan chooses a good player each night but the first.
  const l = new Table([
    ['Lev', 'leviathan'],
    ['Emp', 'empath'],
    ['Poi', 'poisoner'],
    ['Was', 'washerwoman'],
    ['Che', 'chef'],
  ])
    .usually('Poi', 'poison', ['Poi'])
    .usually('Lev', 'choose', 'first')
    .clock('night');
  for (let day = 1; day <= 4; day += 1) nextNight(l);
  expect(l.world.over).toBeNull();
  nextNight(l);
  expect(l.world.over).toBe('evil');
});

test("the Al-Hadikhia's three live or die as each chooses, and all die if all would live", () => {
  // (The Imp's place is before the Al-Hadikhia's: it kills the Poisoner.)
  const made = () => nextNight(night(['Alh', 'alhadikhia']).usually('Imp', 'kill', ['Poi']));
  // Bit n of the alternative is the nth player choosing to die; none set, all three chose to live.
  let t = made().run('Alh', 'choose', ['Emp', 'Was', 'Che'], { 'Alh/choose/either': 0 });
  expect(['Emp', 'Was', 'Che'].map((name) => t.alive(name))).toEqual([false, false, false]);
  t = made().run('Alh', 'choose', ['Emp', 'Was', 'Che'], { 'Alh/choose/either': 2 });
  expect(['Emp', 'Was', 'Che'].map((name) => t.alive(name))).toEqual([true, false, true]);
  // One already dead who chooses to live is alive again.
  t = made();
  t.play({ type: 'kill', player: t.id('Emp') });
  t.run('Alh', 'choose', ['Emp', 'Was', 'Che'], { 'Alh/choose/either': 2 });
  expect(['Emp', 'Was', 'Che'].map((name) => t.alive(name))).toEqual([true, false, true]);
});

test.section('Travellers');

test('the Harlot and the player chosen may both die, the Gunslinger and the Gangster kill by day', () => {
  let t = nextNight(night(['Har', 'harlot'])).run('Har', 'ask', ['Emp'], { 'Har/ask/either': 1 });
  expect([t.alive('Har'), t.alive('Emp')]).toEqual([false, false]);
  t = nextNight(night(['Har', 'harlot'])).run('Har', 'ask', ['Emp'], { 'Har/ask/either': 0 });
  expect([t.alive('Har'), t.alive('Emp')]).toEqual([true, true]);
  t = nextDay(night(['Gun', 'gunslinger'])).run('Gun', 'shoot', ['Was']);
  expect(t.alive('Was')).toBe(false);
  // The Gangster's neighbours are the Chef (the table is a ring) and the Empath.
  t = nextDay(night(['Gan', 'gangster'])).run('Gan', 'kill', ['Che']);
  expect(t.alive('Che')).toBe(false);
});

test('the Cacklejack spares one player, and the Storyteller changes another that night', () => {
  const t = nextDay(night(['Cac', 'cacklejack'])).run('Cac', 'spare', ['Emp']);
  t.clock('dusk', 'night').run('Cac', 'change', ['Was', { character: 'steward' }]);
  expect(t.character('Was')).toBe('steward');
});

test('the Judge passes the execution of the nominee, once', () => {
  const t = nextDay(night(['Jud', 'judge'])).nominate('Poi', 'Was');
  t.run('Jud', 'judge', [], { 'Jud/judge/either': 0 });
  expect(t.alive('Was')).toBe(false);
});
