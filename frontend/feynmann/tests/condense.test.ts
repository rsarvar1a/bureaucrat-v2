import { expect, test } from 'bun:test';
import { condense, touched } from '../src/engine/condense';
import { emptyTree, goto, line, play, worlds, type Tree } from '../src/engine/tree';
import type { Mutation } from '../src/engine/types';
import { MECHANISMS } from './mechanisms';

const at = worlds(MECHANISMS);
const build = (
  make: (tree: Tree, id: (name: string) => string, instance: (ability: string) => string) => Mutation[],
) => {
  let tree = emptyTree();
  for (const [name, character] of [
    ['Ana', 'venomer'],
    ['Bo', 'watcher'],
    ['Cy', 'stalker'],
    ['Dee', 'martyr'],
  ] as const)
    tree = play(tree, { type: 'addPlayer', name, character });
  const world = at(tree, tree.cursor);
  for (const mutation of make(
    tree,
    (name) => world.players.find((p) => p.name === name)!.id,
    (ability) => world.instances.find((x) => x.ability === ability)!.id,
  ))
    tree = play(tree, mutation);
  return tree;
};
const shape = (tree: Tree) => condense(line(tree), tree, (id) => at(tree, id)).map((group) => group.length);

test('setup is one column, and so is a night whose actions touch different lanes', () => {
  const tree = build((_, id, instance) => [
    { type: 'clock', to: 'night' },
    { type: 'act', instance: instance('venomer'), action: 'poison', choice: { player: id('Bo') } },
    { type: 'note', text: 'Bo learns 1.' },
    { type: 'act', instance: instance('stalker'), action: 'kill', choice: { player: id('Dee') } },
    { type: 'clock', to: 'day' },
  ]);
  // start with the four seatings; the night with its three steps; the day. The cursor ends the last.
  expect(shape(tree)).toEqual([5, 4, 1]);
});

test('a lane that changes twice is not folded: the second change begins a column', () => {
  const tree = build((_, id) => [
    { type: 'clock', to: 'night' },
    { type: 'kill', player: id('Bo') },
    { type: 'revive', player: id('Bo') },
    { type: 'kill', player: id('Cy') },
  ]);
  expect(shape(tree)).toEqual([5, 2, 2]);
});

test('the cursor and a branch point each end a column', () => {
  let tree = build((_, id) => [
    { type: 'kill', player: id('Bo') },
    { type: 'kill', player: id('Cy') },
  ]);
  const ids = line(tree),
    second = ids[2]!;
  // Cy is seated and then killed after the cursor: two changes to one lane, so two columns.
  expect(shape(goto(tree, second))).toEqual([3, 3, 1]);
  tree = play(goto(tree, second), { type: 'clock', to: 'night' });
  // The second seating now has two ways on, so the column stops there whichever is followed.
  expect(shape(tree)[0]).toBe(3);
});

test('touched names the lanes that read differently', () => {
  const tree = build((_, id) => [{ type: 'kill', player: id('Bo') }]),
    ids = line(tree),
    before = at(tree, ids.at(-2)!),
    after = at(tree, ids.at(-1)!);
  const bo = after.players.find((p) => p.name === 'Bo')!.id,
    watcher = after.instances.find((x) => x.ability === 'watcher')!.id;
  expect([...touched(before, after)].sort()).toEqual(['p:' + bo, 'x:' + watcher].sort());
});
