import { expect } from 'bun:test';
import { dayExecution, onBlock, openNomination, threshold } from '../src/engine/day';
import { reading } from '../src/engine/derive';
import { offersOf, questionsOf } from '../src/engine/offer';
import { sheetOf } from '../src/engine/sheet';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

const test = props('rules', 'Microprops', 'Rules');

// The rules of the theory that no proposition turns on, each played once: the limits of the day, a
// dead player's vote, a kill the Storyteller may prevent, grants that follow whom they name, how the
// game ends, and the night as its sheet steps it.

const town = (...more: [string, string][]) =>
  new Table([
    ['Imp', 'imp'],
    ['Poi', 'poisoner'],
    ['A', 'washerwoman'],
    ['B', 'empath'],
    ['C', 'chef'],
    ...more,
  ]).usually('Poi', 'poison', ['C']);
const open = (t: Table) => t.world.asked.filter((ask) => ask.open).map((ask) => ask.part);

test.section('The day');

test('D1: one nomination each, of someone not yet nominated, by day, by the living', () => {
  const t = town().clock('night');
  expect(t.refusal(() => t.nominate('A', 'B'))).toContain('only by day');
  t.play({ type: 'kill', player: t.id('C') })
    .clock('day')
    .nominate('A', 'B');
  expect(openNomination(t.world)?.whom).toBe(t.id('B'));
  expect(t.refusal(() => t.nominate('A', 'Imp'))).toContain('already nominated');
  expect(t.refusal(() => t.nominate('Poi', 'B'))).toContain('already been nominated');
  expect(t.refusal(() => t.nominate('C', 'Imp'))).toContain('the dead do not nominate');
  // The dead may be nominated, and a new nomination closes the one before it with the votes it has.
  t.nominate('B', 'C');
  expect(t.recorded('nominated')).toHaveLength(2);
  expect(t.recorded('closed').map((e) => [e.whom, e.tally])).toEqual([[t.id('B'), 0]]);
  // The next day the limits are that day's.
  // (The Imp chooses the Chef, who is dead already.)
  t.clock('dusk', 'night').run('Imp', 'kill', ['C']).clock('day').nominate('A', 'B');
  expect(t.recorded('nominated')).toHaveLength(3);
});

test('D3c: the block is the greatest tally that reached its threshold, if one alone has it', () => {
  const t = town(['D', 'sage']).clock('night', 'day');
  expect(threshold(t.world, reading(t.world))).toBe(3);
  t.nominate('A', 'B').vote('A', 'C');
  expect(onBlock(t.world)).toBe(null);
  t.nominate('B', 'C').vote('A', 'B', 'D');
  expect(onBlock(t.world)?.whom).toBe(t.id('C'));
  t.nominate('C', 'D').vote('A', 'B', 'C');
  // A tie: nobody is on the block, and there is no execution today.
  expect(onBlock(t.world)).toBe(null);
  t.execute();
  expect(t.log).toContain('Nobody is on the block');
  expect(dayExecution(t.world)).toBe(undefined);
  t.nominate('D', 'Imp').vote('A', 'B', 'C', 'D').execute();
  expect(t.alive('Imp')).toBe(false);
  expect(t.world.over).toBe('good');
});

test('V4: a dead player votes once, and a revival gives the vote back', () => {
  const t = town(['Pro', 'professor']).clock('night');
  t.play({ type: 'kill', player: t.id('A') }).clock('day');
  t.nominate('B', 'C').vote('A', 'B');
  expect(t.recorded('closed').at(-1)?.tally).toBe(2);
  // A second vote from the dead is no vote: the tally is not taken, and nothing is recorded of it.
  t.nominate('C', 'B');
  expect(t.refusal(() => t.vote('A', 'C'))).toContain('no vote left');
  expect([t.recorded('voted').length, t.recorded('closed').length]).toEqual([2, 1]);
  t.vote('C');
  expect(t.recorded('closed').at(-1)?.tally).toBe(1);
  // (The Imp chooses A, who is dead already; then the Professor.)
  t.clock('dusk', 'night').run('Imp', 'kill', ['A']).run('Pro', 'revive', ['A']);
  expect(t.world.players.find((p) => p.name === 'A')?.voteSpent).toBe(undefined);
});

test('K3: the Pacifist lets the Storyteller spare a good player who is executed, and only a good one', () => {
  const made = () => town(['Pac', 'pacifist']).clock('night', 'day');
  let t = made().execute('A');
  expect(t.alive('A')).toBe(false);
  expect(questionsOf(t.world, CLOCKTOWER, []).map((q) => [q.ask.open, q.options])).toEqual([
    [true, ['A dies', 'A is spared']],
  ]);
  t = made().execute('A', { 'Pac/mercy/prevent': 1 });
  expect(t.alive('A')).toBe(true);
  expect(t.recorded('survived').map((e) => e.who)).toEqual([t.id('A')]);
  expect(dayExecution(t.world)?.who).toBe(t.id('A'));
  t = made().execute('Poi', { 'Pac/mercy/prevent': 1 });
  expect(t.alive('Poi')).toBe(false);
  expect(t.world.asked).toEqual([]);
});

test("D4: a Mutant executed for madness as the day's execution closes the day", () => {
  const t = town(['Mut', 'mutant']).clock('night', 'day');
  t.nominate('A', 'B').vote('A', 'B', 'C').run('Mut', 'mad', [], { 'Mut/mad/either': 0 });
  expect(t.alive('Mut')).toBe(false);
  expect(dayExecution(t.world)?.who).toBe(t.id('Mut'));
  expect(t.refusal(() => t.execute())).toContain('already happened');
  expect(t.alive('B')).toBe(true);
});

test.section('Registration');

test('G4: a Recluse may register as the Demon to the Slayer, and a shot is spent either way', () => {
  for (const asDemon of [0, 1]) {
    const t = town(['Sla', 'slayer'], ['Rec', 'recluse']).clock('night', 'day');
    t.run('Sla', 'shoot', ['Rec'], { 'Sla/shoot/registers/Rec': asDemon });
    expect(t.alive('Rec')).toBe(asDemon === 0);
    expect(t.instance(t.ability('Sla')).spentParts).toEqual(['shoot']);
  }
  // The Demon itself registers as it is: nothing is asked.
  const t = town(['Sla', 'slayer']).clock('night', 'day').run('Sla', 'shoot', ['Imp']);
  expect(t.alive('Imp')).toBe(false);
  expect(t.world.asked).toEqual([]);
});

test.section('Grants');

test('P5a: a gift to the Demon follows the Demon: gone with the old one, owed afresh to the new', () => {
  const t = town(['Bo', 'boffin']);
  t.run('Bo', 'grant', [{ character: 'sage' }]);
  expect(t.holds('Imp')).toEqual(['imp', 'sage']);
  t.clock('night', 'day', 'dusk', 'night').run('Imp', 'kill', ['Imp'], { 'Imp/pass': ['Poi'] });
  expect(t.character('Poi')).toBe('imp');
  expect(t.holds('Imp')).toEqual(['imp']);
  expect(open(t)).toEqual(['grant']);
  t.run('Bo', 'grant', [{ character: 'dreamer' }]);
  expect(t.holds('Poi')).toEqual(['imp', 'dreamer']);
  expect(t.instance(t.ability('Poi', 'dreamer')).ignoresOwnDroison).toBe(true);
});

test('P6: a selection held to "not in play" is replaced when its character comes into play', () => {
  const t = town(['Bo', 'boffin'], ['Pit', 'pithag']);
  t.run('Bo', 'grant', [{ character: 'sage' }]);
  t.clock('night', 'day', 'dusk', 'night').run('Pit', 'change', ['A', { character: 'sage' }]);
  expect(t.character('A')).toBe('sage');
  expect(t.holds('Imp')).toEqual(['imp']);
  expect(t.log).toContain('P6');
  expect(open(t)).toEqual(['grant']);
});

test('the Cannibal has the ability of whoever the last execution killed, and is poisoned by an evil one', () => {
  const t = town(['Can', 'cannibal'], ['Rec', 'recluse'], ['D', 'sage'])
    .usually('Imp', 'kill', ['C'])
    .clock('night', 'day');
  t.execute('A');
  expect(t.holds('Can')).toEqual(['cannibal', 'washerwoman']);
  t.clock('dusk', 'night', 'day').execute('Poi');
  expect(t.droisoned('Can')).toBe(true);
  expect(t.state('Can', 'washerwoman')).toBe('dormant');
  // A good player dies by execution: the poison ends, and that ability takes the place of the old one.
  t.clock('dusk', 'night', 'day').execute('Rec');
  expect(t.droisoned('Can')).toBe(false);
  expect(t.holds('Can')).toEqual(['cannibal', 'recluse']);
  // R60: dead, the Cannibal keeps an ability that works when dead, as its own holder.
  t.clock('dusk', 'night').play({ type: 'kill', player: t.id('Can') });
  expect([t.state('Can', 'cannibal'), t.state('Can', 'recluse')]).toEqual(['husk', 'functional']);
});

test('A11: a removal makes a husk even of an ability that works when dead, and it is the same ability after', () => {
  const t = town(['Pre', 'preacher'], ['Spy', 'spy']).clock('night');
  const spy = t.ability('Spy');
  expect(t.forces('mayRegister')).toEqual(['spy>Spy']);
  t.run('Pre', 'preach', ['Spy']);
  expect(t.stateOf(spy)).toBe('husk');
  expect(t.forces('mayRegister')).toEqual([]);
  // A good player is chosen: nothing is removed.
  t.clock('day', 'dusk', 'night').run('Pre', 'preach', ['A']);
  expect(t.forces('noAbility')).toEqual(['preacher>Spy']);
  // The Preacher dies: the removal goes with its source, and the Spy's ability is the one it was.
  t.play({ type: 'kill', player: t.id('Pre') });
  expect(t.stateOf(spy)).toBe('functional');
  expect(t.ability('Spy')).toBe(spy);
});

test.section('How the game ends');

test('a functional Heretic turns the result over, and a poisoned one does not', () => {
  const made = () => town(['Her', 'heretic'], ['D', 'sage']).clock('night');
  let t = made().clock('day').execute('Imp');
  expect(t.world.over).toBe('evil');
  t = made().run('Poi', 'poison', ['Her']).clock('day').execute('Imp');
  expect(t.world.over).toBe('good');
});

test('a Saint executed loses the game for their side', () => {
  const t = town(['Sai', 'saint']).clock('night', 'day').execute('Sai');
  expect(t.world.over).toBe('evil');
});

test.section('The night sheet');

test("S1, S2: the sheet gives tonight's entries in order: calls, a trigger's reminder, and who has been called", () => {
  const t = town(['Bar', 'barber'], ['Mon', 'monk']);
  const first = ['poisoner', 'washerwoman', 'empath', 'chef'],
    other = ['poisoner', 'monk', 'imp', 'barber', 'empath'];
  const sheet = (order: string[]) =>
    sheetOf(t.world, CLOCKTOWER, order).map((e) => [e.character, e.kind, e.parts, e.done]);
  // The first night: what "you start knowing" comes up at its place (S4).
  expect(sheet(first)).toEqual([
    ['poisoner', 'call', ['poison'], false],
    ['washerwoman', 'call', ['learn'], false],
    ['empath', 'call', ['learn'], false],
    ['chef', 'call', ['learn'], false],
  ]);
  t.clock('night').run('Poi', 'poison', ['A']);
  expect(sheet(first)[0]).toEqual(['poisoner', 'call', ['poison'], true]);
  // The Barber is executed, and the Demon swaps nobody: that was the tick of the death (P11).
  t.clock('day').execute('Bar', { 'Bar/death': [] }).clock('dusk', 'night');
  // Another night: a trigger's place is a reminder, with nothing to run and nothing judged there.
  expect(sheet(other)).toEqual([
    ['poisoner', 'call', ['poison'], false],
    ['monk', 'call', ['protect'], false],
    ['imp', 'call', ['kill'], false],
    ['barber', 'reminder', [], false],
    ['empath', 'call', ['learn'], false],
  ]);
  // A place with nothing to run is still a call: "you start knowing" was the first night's.
  expect(sheet(['barber', 'washerwoman']).map((e) => e.slice(0, 3))).toEqual([
    ['barber', 'reminder', []],
    ['washerwoman', 'call', []],
  ]);
});

test.section('What is offered');

test('a selection the Storyteller owes is offered with the characters it may be', () => {
  const t = town(['Bo', 'boffin'], ['Alc', 'alchemist']);
  const offers = (name: string) =>
    offersOf(t.world, CLOCKTOWER, t.instance(t.ability(name)), ['sage', 'washerwoman', 'baron', 'dreamer']).map(
      (offer) => [offer.part.id, offer.owed, offer.slots.map((slot) => slot.characters)],
    );
  // A good character not in play for the Demon; a Minion's ability for the Alchemist.
  expect(offers('Bo')).toEqual([['grant', true, [['sage', 'dreamer']]]]);
  expect(offers('Alc')).toEqual([['grant', true, [['baron']]]]);
  t.run('Bo', 'grant', [{ character: 'sage' }]);
  expect(offers('Bo')).toEqual([['grant', false, [['sage', 'dreamer']]]]);
  // A part taken twice at one call asks for its choice twice.
  const sha = new Table([['Sha', 'shabaloth']]);
  expect(
    offersOf(sha.world, CLOCKTOWER, sha.instance(sha.ability('Sha')), []).map((offer) => offer.slots.length),
  ).toEqual([2]);
});
