import { expect, test } from 'bun:test';
import { decisions, emptyTree, goto, outline, play, prune, stepOf, tag, undo, type Tree } from '../src/engine/tree';

const note = (text: string) => ({ type: 'note', text }) as const;
const plays = (tree: Tree, ...texts: string[]) => texts.reduce((t, text) => play(t, note(text)), tree);

test('a line with nothing to choose is one run, numbered from the start', () => {
  const tree = plays(emptyTree(), 'a', 'b', 'c'),
    run = outline(tree);
  expect(run.steps.length).toBe(4);
  expect(run.ways).toEqual([]);
  expect(run.steps.map((id) => stepOf(tree, id))).toEqual([0, 1, 2, 3]);
});

test('each decision is a folder deeper, the line being followed first', () => {
  let tree = plays(emptyTree(), 'a', 'b', 'c');
  const b = tree.nodes[tree.cursor]!.parent!;
  tree = plays(undo(tree), 'other', 'more'); // a second way on from b
  const fork = tree.nodes[tree.cursor]!.parent!;
  tree = plays(undo(tree), 'again'); // and that way forks too
  const run = outline(tree);
  expect(run.steps.at(-1)).toBe(b);
  expect(run.ways.length).toBe(2);
  const [followed, left] = run.ways;
  expect(followed!.id).toBe(fork); // the way redo goes
  expect(followed!.size).toBe(3);
  expect(left!.size).toBe(1);
  expect(followed!.run.steps).toEqual([fork]);
  expect(followed!.run.ways.length).toBe(2);
  expect(decisions(tree)).toEqual([fork, tree.cursor]);
  expect(stepOf(tree, tree.cursor)).toBe(4);
  // going back to the first line puts it first and leaves one decision behind the cursor
  const back = goto(tree, left!.id);
  expect(outline(back).ways[0]!.id).toBe(left!.id);
  expect(decisions(back)).toEqual([left!.id]);
});

test('a note is put on a state, changed, and taken off', () => {
  let tree = plays(emptyTree(), 'a');
  const id = tree.cursor;
  tree = tag(tree, id, '  the Imp starpasses  ');
  expect(tree.nodes[id]!.tag).toBe('the Imp starpasses');
  expect(tag(tree, id, 'x'.repeat(200)).nodes[id]!.tag!.length).toBe(80);
  tree = tag(tree, id, '   ');
  expect('tag' in tree.nodes[id]!).toBe(false);
  expect(tag(tree, 'nowhere', 'x')).toBe(tree);
});

test('a note survives what happens round it', () => {
  let tree = plays(emptyTree(), 'a', 'b');
  const b = tree.cursor;
  tree = tag(tree, b, 'kept');
  tree = plays(undo(tree), 'c');
  expect(goto(tree, b).nodes[b]!.tag).toBe('kept');
  expect(prune(tree, tree.cursor).nodes[b]!.tag).toBe('kept');
});
