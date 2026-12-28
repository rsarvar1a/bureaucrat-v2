import { expect } from 'bun:test';
import { resolveStep } from '../src/assistant/steps';
import { stateText } from '../src/assistant/context';
import { stepCommands, typedCommands } from '../src/commands';
import { offersOf } from '../src/engine/offer';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

const test = props('storyteller', 'Microprops', 'Storyteller');

// What the Storyteller holds (theory A14): a Fabled or a Loric is an ability with no player behind
// it, so it is never dead and never droisoned, and it is put on the table and taken off it as it is.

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
const nextNight = (t: Table) => t.clock('day', 'dusk', 'night');

test.at('Propositions', 'The Storyteller and jinxes');

test('an ability the Storyteller holds is no player, and works whoever is dead or poisoned', () => {
  const t = night().hold('doomsayer');
  expect(t.world.players.length).toBe(5);
  expect([t.state('Storyteller', 'doomsayer'), t.holds('Storyteller')]).toEqual(['functional', ['doomsayer']]);
  for (const name of ['Emp', 'Was', 'Che']) t.play({ type: 'kill', player: t.id(name) });
  t.run('Poi', 'poison', ['Imp']);
  expect(t.state('Storyteller', 'doomsayer')).toBe('functional');
  // Put away, it is gone, and what it placed goes with it.
  const u = night().hold('godofug').run('Storyteller', 'hat', ['Emp']);
  expect(u.forces('voteWeight')).toEqual(['godofug>Emp']);
  u.play({ type: 'release', instance: u.ability('Storyteller', 'godofug') });
  expect([u.forces('voteWeight'), u.holds('Storyteller')]).toEqual([[], []]);
});

test.section('Fabled and Loric');

test('the Doomsayer: a living player calls, once, for the death of one of their own side, with four or more alive', () => {
  const t = night().hold('doomsayer').clock('day').run('Storyteller', 'doom', ['Emp', 'Was']);
  expect([t.alive('Emp'), t.alive('Was')]).toEqual([true, false]);
  // Whoever has called is not offered the call again.
  const offer = offersOf(t.world, CLOCKTOWER, t.instance(t.ability('Storyteller', 'doomsayer')), []).find(
    (one) => one.part.id === 'doom',
  )!;
  expect(offer.slots[0]!.players.includes(t.id('Emp'))).toBe(false);
  expect(offer.slots[0]!.players.includes(t.id('Che'))).toBe(true);
  // With three alive nothing follows.
  t.play({ type: 'kill', player: t.id('Che') }).run('Storyteller', 'doom', ['Poi', 'Imp']);
  expect(t.alive('Imp')).toBe(true);
});

test('the Storm Catcher: the character named dies only by execution', () => {
  const made = () =>
    nextNight(
      night()
        .hold('stormcatcher')
        .run('Storyteller', 'name', [{ character: 'empath' }]),
    );
  let t = made().run('Imp', 'kill', ['Emp']);
  expect([t.alive('Emp'), t.forces('protected')]).toEqual([true, ['stormcatcher>Emp']]);
  t = made().run('Imp', 'kill', ['Was']);
  expect(t.alive('Was')).toBe(false);
  t = made().run('Imp', 'kill', ['Was']).clock('day').execute('Emp');
  expect(t.alive('Emp')).toBe(false);
  // It follows the character, not the player: whoever becomes it is kept.
  t = made();
  t.play({ type: 'setCharacter', player: t.id('Was'), character: 'empath' });
  expect(t.forces('protected')).toEqual(['stormcatcher>Emp', 'stormcatcher>Was']);
});

test('the Hindu: the first four to die come back as Travellers of the same alignment', () => {
  const t = nextNight(night().hold('hindu'));
  t.run('Imp', 'kill', ['Emp'], { 'Storyteller/reborn': [{ character: 'gunslinger' }] });
  expect([t.alive('Emp'), t.character('Emp'), t.alignment('Emp')]).toEqual([true, 'gunslinger', 'good']);
  // Left unanswered, the choice is asked for and the death stands meanwhile.
  const u = nextNight(night().hold('hindu')).run('Imp', 'kill', ['Emp']);
  expect([u.alive('Emp'), u.world.asked.some((ask) => ask.open && ask.part === 'reborn')]).toEqual([false, true]);
  // The fifth death is a death.
  for (const name of ['Was', 'Che', 'Poi'])
    t.play({
      type: 'kill',
      player: t.id(name),
      answers: t.answers({ 'Storyteller/reborn': [{ character: 'gunslinger' }] }),
    });
  expect(['Was', 'Che', 'Poi'].map((name) => t.alive(name))).toEqual([true, true, true]);
  t.play({ type: 'kill', player: t.id('Emp'), answers: t.answers({ 'Storyteller/reborn': [{ character: 'judge' }] }) });
  expect(t.alive('Emp')).toBe(false);
});

test('the Revolutionary: one of the pair may register falsely, until the Storyteller says the reading is given', () => {
  const t = night().hold('revolutionary').run('Storyteller', 'pair', ['Emp', 'Was']);
  expect(t.forces('mark')).toEqual(['revolutionary>Emp', 'revolutionary>Was']);
  t.run('Storyteller', 'false', ['Emp']);
  expect(t.forces('mayRegister')).toEqual(['revolutionary>Emp']);
  // The Empath is good, and may now be read as evil.
  const seemsEvil = { count: { all: [{ is: { character: 'empath' } }, { registers: { alignment: 'evil' } }] }, min: 1 };
  expect([t.reads('Che', seemsEvil), t.reads('Che', seemsEvil, true)]).toEqual([false, true]);
  t.run('Storyteller', 'true');
  expect(t.forces('mayRegister')).toEqual([]);
  // Once per game.
  expect(t.refusal(() => t.run('Storyteller', 'false', ['Was']))).toContain('already been used');
  expect(t.forces('mayRegister')).toEqual([]);
});

test('the Ug hat is one hat: whoever has it votes twice', () => {
  const t = night().hold('godofug').run('Storyteller', 'hat', ['Emp']).run('Storyteller', 'hat', ['Was']);
  expect(t.forces('voteWeight')).toEqual(['godofug>Was']);
});

test('the Ferryman gives the dead their votes back, by day and once', () => {
  const t = night().hold('ferryman');
  t.play({ type: 'kill', player: t.id('Emp') });
  t.clock('day').nominate('Poi', 'Was').vote('Emp');
  expect(t.world.players.find((p) => p.name === 'Emp')!.voteSpent).toBe(true);
  t.run('Storyteller', 'ferry');
  expect(t.world.players.find((p) => p.name === 'Emp')!.voteSpent).toBe(false);
});

test('the Fiddler ends the game for the side of one of the two', () => {
  let t = night().hold('fiddler').run('Storyteller', 'fiddle', ['Imp', 'Emp'], { 'Storyteller/fiddle/either': 0 });
  expect(t.world.over).toBe('evil');
  t = night().hold('fiddler').run('Storyteller', 'fiddle', ['Imp', 'Emp'], { 'Storyteller/fiddle/either': 1 });
  expect(t.world.over).toBe('good');
});

test('the Ventriloquist may spare a player executed today, and the Toymaker lets the Demon rest only at night', () => {
  const t = night().hold('ventriloquist').hold('toymaker');
  t.run('Storyteller', 'rest', [], {}, 'toymaker');
  expect(t.recorded('called').some((e) => e.part === 'rest')).toBe(true);
  t.clock('day').run('Storyteller', 'rest', [], {}, 'toymaker');
  expect(t.recorded('called').filter((e) => e.part === 'rest').length).toBe(1);
  t.run('Storyteller', 'spare', ['Emp']);
  expect(t.forces('mayPrevent')).toEqual(['ventriloquist>Emp']);
  t.clock('dusk');
  expect(t.forces('mayPrevent')).toEqual([]);
});

test.at('Propositions', 'The Storyteller and jinxes');

test('Plague Doctor: when they die the Storyteller gains a Minion ability, and it is no player’s to stop', () => {
  const made = () => {
    const t = new Table(seats(['Pla', 'plaguedoctor'])).usually('Poi', 'poison', ['Poi']).clock('night', 'day');
    return t.nominate('Emp', 'Pla').vote('Emp', 'Was', 'Che');
  };
  // Which Minion is the Storyteller's to say: unsaid, it is asked.
  expect(made().execute().world.asked.length).toBe(1);
  const t = made().execute(undefined, { 'Pla/death': [{ character: 'poisoner' }] });
  expect([t.alive('Pla'), t.holds('Storyteller'), t.state('Storyteller', 'poisoner')]).toEqual([
    false,
    ['poisoner'],
    'functional',
  ]);
  // Two Poisoner abilities share a place, and are one tick (S1): the Poisoner's own is turned on themself.
  t.clock('dusk', 'night').together([
    ['Storyteller', 'poison', ['Emp']],
    ['Poi', 'poison', ['Poi']],
  ]);
  expect([t.droisoned('Emp'), t.forces()]).toEqual([true, ['poisoner>Emp', 'poisoner>Poi']]);
  // It is not bound to the Plague Doctor's ability (R63): the Plague Doctor another character, it stays.
  t.play({ type: 'setCharacter', player: t.id('Pla'), character: 'chef' });
  expect(t.state('Storyteller', 'poisoner')).toBe('functional');
});

test.section('Fabled and Loric');

test('what the Storyteller holds counts the days of the game, whenever it came to the table', () => {
  const t = night().usually('Imp', 'kill', ['Che']);
  nextNight(t);
  nextNight(t).hold('doomsayer');
  expect(t.reads('Storyteller', { days: 2 })).toBe(true);
});

test.section('In the app');

test('the palette and the assistant put a Fabled on the table as it is, and run what the Storyteller holds', () => {
  const t = night(),
    every = CLOCKTOWER.characters.map((c) => c.id);
  expect(typedCommands(t.world, CLOCKTOWER, ['doomsayer'], 'add x as doomsayer').map((c) => c.mutation)).toEqual([
    { type: 'hold', character: 'doomsayer' },
  ]);
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'add', character: 'Doomsayer' })).toEqual({
    ok: true,
    mutation: { type: 'hold', character: 'doomsayer' },
  });
  t.hold('godofug');
  const hat = t.ability('Storyteller', 'godofug'),
    act = resolveStep(t.world, CLOCKTOWER, {
      do: 'act',
      player: 'Storyteller',
      character: 'God of Ug',
      target_player: 'Emp',
    });
  expect(act.ok && act.mutation).toEqual({
    type: 'run',
    instance: hat,
    part: 'hat',
    choices: [{ player: t.id('Emp') }],
  });
  const mine = stepCommands(t.world, CLOCKTOWER, every).filter((c) => c.group === 'Storyteller');
  expect(mine.filter((c) => c.mutation.type === 'run').length).toBe(t.world.players.length);
  expect(mine.some((c) => c.mutation.type === 'release')).toBe(true);
  expect(stateText(t.world, CLOCKTOWER)).toContain('The Storyteller holds');
});
