import { expect, test } from 'bun:test';
import { reading, standing } from '../src/engine/derive';
import { apply } from '../src/engine/mutate';
import { happened } from '../src/engine/record';
import { emptyTree, goto, line, play, prune, redo, sibling, undo, worlds } from '../src/engine/tree';
import { emptyWorld, type Mutation, type World } from '../src/engine/types';
import { MECHANISMS } from './mechanisms';

const run = (mutations: Mutation[], from: World = emptyWorld()) =>
  mutations.reduce((world, m) => apply(world, m, MECHANISMS), from);
/** The phases in their order: the clock is not moved past one. */
const to = (world: World, ...phases: ('night' | 'day' | 'dusk')[]) =>
  run(
    phases.map((phase): Mutation => ({ type: 'clock', to: phase })),
    world,
  );
const add = (name: string, character: string): Mutation => ({ type: 'addPlayer', name, character });
const pid = (world: World, name: string) => world.players.find((p) => p.name === name)!.id;
const inst = (world: World, name: string, ability: string) =>
  world.instances.find((x) => x.holder === pid(world, name) && x.ability === ability && !x.gone)!;
const state = (world: World, name: string, ability: string) =>
  standing(world, reading(world), inst(world, name, ability)).state;
const droisoned = (world: World, name: string) => reading(world).droisoners(pid(world, name)).length > 0;
const act = (
  world: World,
  name: string,
  ability: string,
  action: string,
  choice: { player?: string; character?: string },
): Mutation => ({
  type: 'act',
  instance: inst(world, name, ability).id,
  action,
  choice: choice.player ? { player: pid(world, choice.player) } : choice,
});

test('a poison suspends, and ends at dusk', () => {
  let w = run([add('A', 'venomer'), add('B', 'watcher'), { type: 'clock', to: 'night' }]);
  w = apply(w, act(w, 'A', 'venomer', 'poison', { player: 'B' }), MECHANISMS);
  expect(state(w, 'B', 'watcher')).toBe('dormant');
  w = to(w, 'day', 'dusk');
  expect(state(w, 'B', 'watcher')).toBe('functional');
});

test('a field survives its own consequence (a ring of one)', () => {
  let w = run([add('S', 'reveller')]);
  w = apply(w, act(w, 'S', 'reveller', 'revel', { player: 'S' }), MECHANISMS);
  expect(droisoned(w, 'S')).toBe(true);
  expect(state(w, 'S', 'reveller')).toBe('dormant');
});

test('a field held down from outside drops, and returns', () => {
  let w = run([add('A', 'venomer'), add('B', 'venomer'), add('C', 'watcher')]);
  w = apply(w, act(w, 'B', 'venomer', 'poison', { player: 'C' }), MECHANISMS);
  w = apply(w, act(w, 'A', 'venomer', 'poison', { player: 'B' }), MECHANISMS);
  expect(droisoned(w, 'C')).toBe(false);
  w = apply(w, { type: 'kill', player: pid(w, 'A') }, MECHANISMS);
  expect(droisoned(w, 'C')).toBe(true);
});

test('three in a ring are all droisoned, until one runs out (Proposition 17)', () => {
  // Silencer drunks the Venomer; the Mimic takes Silencer, freeing the Venomer, who poisons the Mimic.
  let w = run([add('Cou', 'silencer'), add('Poi', 'venomer'), add('Phi', 'mimic'), { type: 'clock', to: 'night' }]);
  w = apply(w, act(w, 'Cou', 'silencer', 'silence', { character: 'venomer' }), MECHANISMS);
  expect(droisoned(w, 'Poi')).toBe(true);
  w = to(w, 'day', 'dusk', 'night');
  w = apply(w, act(w, 'Phi', 'mimic', 'mimic', { character: 'silencer' }), MECHANISMS);
  expect([droisoned(w, 'Cou'), droisoned(w, 'Poi'), droisoned(w, 'Phi')]).toEqual([true, false, false]);
  w = apply(w, act(w, 'Poi', 'venomer', 'poison', { player: 'Phi' }), MECHANISMS);
  expect([droisoned(w, 'Cou'), droisoned(w, 'Poi'), droisoned(w, 'Phi')]).toEqual([true, true, true]);
  expect(w.unsettled).toBe(false);
  w = to(w, 'day', 'dusk');
  expect([droisoned(w, 'Cou'), droisoned(w, 'Poi'), droisoned(w, 'Phi')]).toEqual([true, false, false]);
});

test('two that could poison each other stay as they were (Proposition 12)', () => {
  let w = run([add('A', 'venomer'), add('B', 'venomer')]);
  w = apply(w, act(w, 'A', 'venomer', 'poison', { player: 'B' }), MECHANISMS);
  w = apply(w, act(w, 'B', 'venomer', 'poison', { player: 'A' }), MECHANISMS);
  expect([droisoned(w, 'A'), droisoned(w, 'B')]).toEqual([false, true]);
});

test('a gain made while droisoned is spent and leaves a phantom that lapses (Proposition 14)', () => {
  let w = run([add('Phi', 'mimic'), add('Poi', 'venomer'), add('Rea', 'watcher'), { type: 'clock', to: 'night' }]);
  w = apply(w, act(w, 'Poi', 'venomer', 'poison', { player: 'Phi' }), MECHANISMS);
  w = apply(w, act(w, 'Phi', 'mimic', 'mimic', { character: 'watcher' }), MECHANISMS);
  expect(inst(w, 'Phi', 'mimic').spent).toBe(true);
  expect(state(w, 'Phi', 'watcher')).toBe('phantom');
  expect(droisoned(w, 'Rea')).toBe(false);
  w = to(w, 'day', 'dusk');
  expect(state(w, 'Phi', 'watcher')).toBe('phantom');
  w = to(w, 'night');
  expect(w.instances.find((x) => x.holder === pid(w, 'Phi') && x.ability === 'watcher')!.gone).toBe(true);
});

test('a grant made while droisoned is a pretence, and becomes real once made (Proposition 15)', () => {
  let w = run([add('Ana', 'apothecary'), add('Poi', 'venomer'), { type: 'clock', to: 'night' }]);
  w = apply(w, act(w, 'Poi', 'venomer', 'poison', { player: 'Ana' }), MECHANISMS);
  w = apply(w, act(w, 'Ana', 'apothecary', 'grant', { character: 'venomer' }), MECHANISMS);
  expect(state(w, 'Ana', 'venomer')).toBe('phantom');
  w = to(w, 'day', 'dusk');
  const pretence = inst(w, 'Ana', 'venomer').id;
  w = apply(w, act(w, 'Ana', 'apothecary', 'grant', { character: 'venomer' }), MECHANISMS);
  expect(state(w, 'Ana', 'venomer')).toBe('functional');
  expect(inst(w, 'Ana', 'venomer').id).toBe(pretence);
});

test("a gift held down from afar is dormant and not called; the Fiend's own droison does not touch it", () => {
  let w = run([add('Bo', 'patron'), add('Dem', 'stalker'), add('Poi', 'venomer')]);
  w = apply(w, act(w, 'Bo', 'patron', 'grant', { character: 'watcher' }), MECHANISMS);
  expect(state(w, 'Dem', 'watcher')).toBe('functional');
  let x = apply(w, act(w, 'Poi', 'venomer', 'poison', { player: 'Dem' }), MECHANISMS);
  expect([state(x, 'Dem', 'stalker'), state(x, 'Dem', 'watcher')]).toEqual(['dormant', 'functional']);
  x = apply(w, act(w, 'Poi', 'venomer', 'poison', { player: 'Bo' }), MECHANISMS);
  expect(state(x, 'Dem', 'watcher')).toBe('dormant');
  expect(reading(x).presents(inst(x, 'Dem', 'watcher').id)).toBe(false);
});

test('death makes husks, spares what works when dead, and revival replaces them', () => {
  let w = run([add('A', 'watcher'), add('M', 'martyr')]);
  w = run(
    [
      { type: 'kill', player: pid(w, 'A') },
      { type: 'kill', player: pid(w, 'M') },
    ],
    w,
  );
  expect([state(w, 'A', 'watcher'), state(w, 'M', 'martyr')]).toEqual(['husk', 'functional']);
  const before = inst(w, 'A', 'watcher').id;
  w = apply(w, { type: 'revive', player: pid(w, 'A') }, MECHANISMS);
  expect(inst(w, 'A', 'watcher').id).not.toBe(before);
  expect(state(w, 'A', 'watcher')).toBe('functional');
});

test('the tree: undo, redo, branching and switching variations', () => {
  const at = worlds(MECHANISMS);
  let t = play(play(emptyTree(), add('A', 'watcher')), add('B', 'venomer'));
  const two = t.cursor;
  t = undo(t);
  expect(at(t, t.cursor).players.length).toBe(1);
  t = redo(t);
  expect(t.cursor).toBe(two);
  t = play(undo(t), add('C', 'stalker'));
  expect(at(t, t.cursor).players.map((p) => p.name)).toEqual(['A', 'C']);
  expect(t.nodes[t.nodes[t.cursor]!.parent!]!.children.length).toBe(2);
  t = sibling(t, 1);
  expect(t.cursor).toBe(two);
  expect(line(t).at(-1)).toBe(two);
  t = play(undo(t), add('B', 'venomer'));
  expect(t.cursor).toBe(two);
  t = prune(goto(t, two), two);
  expect(Object.keys(t.nodes).length).toBe(3);
});

test('a death is recorded with its cause and its tick, and the record only grows', () => {
  let w = run([add('A', 'venomer'), add('B', 'watcher'), { type: 'clock', to: 'night' }]);
  const before = w.tick;
  w = apply(w, { type: 'kill', player: pid(w, 'B'), cause: { by: 'execution' } }, MECHANISMS);
  expect(w.tick).toBe(before + 1);
  expect(w.record).toEqual([
    {
      event: 'died',
      who: pid(w, 'B'),
      cause: { by: 'execution' },
      tick: w.tick,
      clock: { phase: 'night', n: 1 },
      // The player as they were when the line was written, for a later look back (D6).
      was: { [pid(w, 'B')]: { character: 'watcher', alignment: 'good', alive: false } },
    },
  ]);
  w = apply(w, { type: 'kill', player: pid(w, 'B') }, MECHANISMS);
  expect(w.record).toHaveLength(1);
  w = run(
    [
      { type: 'revive', player: pid(w, 'B') },
      { type: 'kill', player: pid(w, 'B') },
    ],
    w,
  );
  expect(w.record.map((e) => (e.event === 'died' ? e.cause.by : e.event))).toEqual(['execution', 'outside']);
});

test('a choice is recorded whether or not the ability was working', () => {
  let w = run([add('A', 'venomer'), add('B', 'venomer'), add('C', 'watcher'), { type: 'clock', to: 'night' }]);
  w = apply(w, act(w, 'A', 'venomer', 'poison', { player: 'B' }), MECHANISMS);
  expect(droisoned(w, 'B')).toBe(true);
  w = apply(w, act(w, 'B', 'venomer', 'poison', { player: 'C' }), MECHANISMS);
  expect(droisoned(w, 'C')).toBe(false);
  expect(w.record.map((e) => (e.event === 'chose' ? [e.by, e.part, e.player] : e.event))).toEqual([
    [pid(w, 'A'), 'poison', pid(w, 'B')],
    [pid(w, 'B'), 'poison', pid(w, 'C')],
  ]);
});

test('a look back is of today, of tonight, or of any time', () => {
  let w = run([add('A', 'watcher'), add('B', 'watcher'), add('C', 'watcher'), { type: 'clock', to: 'night' }]);
  w = apply(w, { type: 'kill', player: pid(w, 'A') }, MECHANISMS);
  expect(happened(w, 'tonight')).toHaveLength(1);
  expect(happened(w, 'today')).toHaveLength(0);
  w = run(
    [
      { type: 'clock', to: 'day' },
      { type: 'kill', player: pid(w, 'B'), cause: { by: 'execution' } },
    ],
    w,
  );
  expect(happened(w, 'today').map((e) => e.event === 'died' && e.who)).toEqual([pid(w, 'B')]);
  w = run(
    [
      { type: 'clock', to: 'dusk' },
      { type: 'clock', to: 'night' },
    ],
    w,
  );
  expect(happened(w, 'today').map((e) => e.event === 'died' && e.who)).toEqual([pid(w, 'B')]);
  expect(happened(w, 'tonight')).toHaveLength(0);
  expect(happened(w, 'ever')).toHaveLength(2);
});
