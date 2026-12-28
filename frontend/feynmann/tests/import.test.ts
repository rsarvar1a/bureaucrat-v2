import { expect, test } from 'bun:test';
import { emptyTree, goto, insert, play, worlds, type Tree } from '../src/engine/tree';
import type { CheckpointSeat } from '../src/engine/types';
import { readState, unpack } from '../src/import/grimoire';
import { MECHANISMS } from './mechanisms';

const seat = (name: string, character: string, more: Partial<CheckpointSeat> = {}): CheckpointSeat => ({
  name,
  character,
  alignment: null,
  alive: true,
  droisoned: false,
  ...more,
});
const TABLE = [seat('Ana', 'watcher'), seat('Bo', 'venomer'), seat('Cy', 'reveller')];
const LATER = [
  seat('Ana', 'watcher'),
  seat('Bo', 'venomer', { alive: false }),
  seat('Cy', 'reveller', { droisoned: true }),
];
const last = (tree: Tree) => {
  let id = tree.cursor;
  while (tree.nodes[id]!.main) id = tree.nodes[id]!.main!;
  return id;
};

test('a checkpoint on an empty table sets it up and leaves nothing unexplained', () => {
  const at = worlds(MECHANISMS),
    tree = play(emptyTree(), { type: 'checkpoint', label: 'setup', seats: TABLE });
  const world = at(tree, tree.cursor);
  expect(world.players.map((p) => p.name)).toEqual(['Ana', 'Bo', 'Cy']);
  expect(world.players.map((p) => p.alignment)).toEqual(['good', 'evil', 'good']);
  expect(world.instances.length).toBe(3);
  expect(world.residual).toEqual([]);
});

test('a later checkpoint lists what nothing before it explains, and steps put in before it take that over', () => {
  const at = worlds(MECHANISMS);
  let tree = play(emptyTree(), { type: 'checkpoint', label: 'setup', seats: TABLE });
  const setup = tree.cursor;
  tree = play(tree, { type: 'checkpoint', label: 'night 2', seats: LATER });
  const later = tree.cursor,
    ids = at(tree, later).players.map((p) => p.id);
  expect(at(tree, later).residual.length).toBe(2);
  expect(at(tree, later).players.map((p) => p.alive)).toEqual([true, false, true]);

  tree = insert(goto(tree, setup), { type: 'clock', to: 'night' });
  tree = insert(tree, { type: 'kill', player: ids[1]! });
  expect(last(tree)).toBe(later);
  expect(at(tree, later).residual).toEqual(['Cy is marked drunk or poisoned, by nothing here.']);

  tree = insert(tree, { type: 'droison', target: ids[2]!, source: null, until: null });
  expect(at(tree, later).residual).toEqual([]);
  // What the table made keeps its names however much is put in before the checkpoint.
  expect(at(tree, later).players.map((p) => p.id)).toEqual(ids);
  expect(at(tree, later).clock).toEqual({ phase: 'night', n: 1 });
});

test('a checkpoint follows a change of character, a new seat, a departure and the seating order', () => {
  const at = worlds(MECHANISMS);
  let tree = play(emptyTree(), { type: 'checkpoint', label: 'setup', seats: TABLE });
  tree = play(tree, {
    type: 'checkpoint',
    label: 'later',
    seats: [seat('Cy', 'mimic'), seat('Ana', 'watcher'), seat('Dee', 'martyr')],
  });
  const world = at(tree, tree.cursor);
  expect(world.players.map((p) => p.name + ':' + p.character)).toEqual(['Cy:mimic', 'Ana:watcher', 'Dee:martyr']);
  expect(world.residual.length).toBe(4);
});

test('insert with nothing after the cursor is an ordinary step', () => {
  const tree = insert(emptyTree(), { type: 'clock', to: 'night' });
  expect(tree.nodes[tree.cursor]!.children).toEqual([]);
  expect(tree.nodes[tree.root]!.main).toBe(tree.cursor);
});

test('a grimoire state is read into seats, packed or plain', async () => {
  const state = {
    format: 'grimoire.state',
    version: 1,
    game: {
      name: 'Friday',
      seats: [
        { id: 'a', name: 'Ana', character: 'watcher', alignment: null, dead: false, voteUsed: false, reminders: [] },
        {
          id: 'b',
          name: 'Ana',
          character: 'Venomer',
          alignment: 'good',
          dead: true,
          voteUsed: false,
          reminders: [{ id: 'r', character: 'venomer', text: 'Poisoned' }],
        },
        { id: 'c', name: '', character: 'imp', alignment: null, dead: false, voteUsed: false, reminders: [] },
      ],
    },
  };
  const bytes = new Uint8Array(
    await new Response(
      new Blob([JSON.stringify(state)]).stream().pipeThrough(new CompressionStream('deflate-raw')),
    ).arrayBuffer(),
  );
  const packed =
    'grim1.' +
    btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  for (const text of [packed, JSON.stringify(state)]) {
    const read = readState(await unpack(text), MECHANISMS);
    if (!read.ok) throw new Error(read.reason);
    expect(read.label).toBe('Friday');
    expect(read.seats).toEqual([
      { name: 'Ana', character: 'watcher', alignment: null, alive: true, droisoned: false },
      { name: 'Ana (2)', character: 'venomer', alignment: 'good', alive: false, droisoned: true },
      { name: 'Seat 3', character: null, alignment: null, alive: true, droisoned: false },
    ]);
    expect(read.unknown).toEqual(['imp']);
  }
  expect(await unpack('nonsense')).toBeNull();
  expect(readState(null, MECHANISMS).ok).toBe(false);
});

test('a state brings its script along when the rulepack can read it', () => {
  const seats = [{ name: 'Ana', character: 'watcher' }];
  const own = readState(
    { format: 'grimoire.state', game: { seats, script: { kind: 'edition', edition: 'mechanisms' } } },
    MECHANISMS,
  );
  expect(own.ok && own.script).toEqual({ kind: 'edition', edition: 'mechanisms' });
  expect(own.ok && own.scriptName).toBe('Mechanisms');
  const raw = [{ id: '_meta', name: 'Two of them' }, 'venomer', 'Watcher'];
  const custom = readState(
    { format: 'grimoire.state', game: { seats, script: { kind: 'custom', raw, source: '' } } },
    MECHANISMS,
  );
  expect(custom.ok && custom.script).toEqual({ kind: 'custom', raw });
  expect(custom.ok && custom.scriptName).toBe('Two of them');
  const none = readState(
    { format: 'grimoire.state', game: { seats, script: { kind: 'edition', edition: 'tb' } } },
    MECHANISMS,
  );
  expect(none.ok && none.script).toBeNull();
});
