import { expect, test } from 'bun:test';
import { bundleOf, EMPTY, addFolder, moveItems, placeImport, filesIn, foldersIn } from '@shared/library/library';
import { answer, emptyTree, play, reviveTree, undo, worlds } from '../src/engine/tree';
import { BLANK, infoOf, isUpdate, revivePack } from '../src/pack/types';
import {
  carriedPacks,
  endsOf,
  folderFile,
  newScenario,
  readScenarios,
  reviveScenario,
  scenarioFile,
  scriptLabel,
  stepsOf,
  type Scenario,
} from '../src/scenario';
import { CLOCKTOWER } from './clocktower';
import { MECHANISMS } from './mechanisms';

const ids = () => {
  let n = 0;
  return () => 'id' + ++n;
};
/** What a file is once written and read: nothing that JSON does not carry. */
const written = (value: unknown): unknown => JSON.parse(JSON.stringify(value));
const played = (): Scenario => {
  let tree = emptyTree();
  tree = play(tree, { type: 'addPlayer', name: 'Ada', character: 'watcher' });
  tree = play(tree, { type: 'addPlayer', name: 'Bo', character: 'venomer' });
  tree = play(undo(tree), { type: 'addPlayer', name: 'Cy', character: 'venomer' });
  return {
    ...newScenario('s1', 'Two endings', 'mechanisms', { kind: 'edition', edition: 'mechanisms' }, 5),
    tree: { ...tree, script: { kind: 'edition', edition: 'mechanisms' } },
  };
};

test('a scenario comes back from its file whole: every variation, the cursor, the script, its rulepack by name', () => {
  const scenario = played(),
    back = reviveScenario(written(scenarioFile(scenario)), ids());
  expect(back).toEqual(scenario);
  expect(stepsOf(back!)).toBe(3);
  expect(endsOf(back!)).toBe(2);
  expect(scriptLabel(back!, infoOf(MECHANISMS))).toBe('Mechanisms');
  // The same states come out of it.
  const at = worlds(MECHANISMS);
  expect(at(back!.tree, back!.tree.cursor)).toEqual(at(scenario.tree, scenario.tree.cursor));
});

test('a custom script is kept in the scenario itself, and named from its own heading', () => {
  const raw = [{ id: '_meta', name: 'Venom and Watch' }, 'watcher', 'venomer'],
    scenario = newScenario('s1', 'Own script', 'mechanisms', { kind: 'custom', raw }, 5),
    back = reviveScenario(written(scenarioFile(scenario)), ids());
  expect(back?.tree.script).toEqual({ kind: 'custom', raw });
  expect(scriptLabel(back!, infoOf(MECHANISMS))).toBe('Venom and Watch');
  expect(scriptLabel(newScenario('s2', 'None', 'mechanisms'), infoOf(MECHANISMS))).toBe('Every character');
});

test('a file from before scenarios had names is read: a tree and the id of its pack', () => {
  const { tree } = played(),
    back = reviveScenario(written({ format: 'feynmann.scenario', pack: 'mechanisms', tree }), ids(), 9);
  expect(back).toMatchObject({ id: 'id1', name: 'Scenario', pack: 'mechanisms', createdAt: 9, updatedAt: 9 });
  expect(back!.tree).toEqual(tree);
});

test('what is not a scenario is refused, and a damaged tree with it', () => {
  const make = ids();
  expect(reviveScenario(null, make)).toBeNull();
  expect(reviveScenario({ format: 'grimoire.game', tree: emptyTree() }, make)).toBeNull();
  expect(reviveScenario({ name: 'No tree' }, make)).toBeNull();
  const { tree } = played();
  expect(reviveTree({ ...tree, cursor: 'nowhere' })).toBeNull();
  expect(reviveTree({ ...tree, nodes: { ...tree.nodes, n1: { ...tree.nodes['n1'], parent: 'n9' } } })).toBeNull();
  expect(reviveTree({ ...tree, nodes: { ...tree.nodes, n1: { ...tree.nodes['n1'], children: ['n9'] } } })).toBeNull();
  expect(reviveTree({ ...tree, version: 1 })).toBeNull();
});

test('a revived tree counts on from the names it has, so a new step never takes a name in use', () => {
  const { tree } = played(),
    back = reviveTree(written({ ...tree, serial: 0 }))!;
  const next = play(back, { type: 'clock', to: 'night' });
  expect(Object.keys(next.nodes).length).toBe(Object.keys(tree.nodes).length + 1);
  expect(next.nodes[next.cursor]!.parent).toBe(back.cursor);
});

test('a folder goes out with all that is in it and comes back in under a folder of its name', () => {
  const a = played(),
    b = { ...newScenario('s2', 'Inner', 'mechanisms', null, 6) };
  let library = addFolder(EMPTY, 'f1', 'Rulings', null);
  library = addFolder(library, 'f2', 'Poison', 'f1');
  library = moveItems(library, [{ kind: 'file', id: 's1' }], 'f1');
  library = moveItems(library, [{ kind: 'file', id: 's2' }], 'f2');
  const files = { s1: a, s2: b },
    file = written(folderFile(bundleOf(library, files, 'f1', 'Rulings')));
  expect((file as { format: string }).format).toBe('feynmann.folder');
  const incoming = readScenarios(file, ids())!;
  expect(incoming).not.toBeNull();
  // Set down in an empty browser: the folders are made again, and each scenario has a new id of its own.
  const placed = placeImport(EMPTY, [], incoming, null, ids());
  const top = foldersIn(placed.library, null);
  expect(top.map((folder) => folder.name)).toEqual(['Rulings']);
  const kept = Object.fromEntries(placed.files.map((scenario) => [scenario.id, scenario]));
  expect(filesIn(placed.library, kept, top[0]!.id).map((s) => s.name)).toEqual(['Two endings']);
  const inner = foldersIn(placed.library, top[0]!.id);
  expect(inner.map((folder) => folder.name)).toEqual(['Poison']);
  expect(filesIn(placed.library, kept, inner[0]!.id).map((s) => s.name)).toEqual(['Inner']);
  expect(placed.files.find((s) => s.name === 'Two endings')!.tree).toEqual(a.tree);
});

test('one scenario, or a list of them, is read as what to set down', () => {
  const one = readScenarios(written(scenarioFile(played())), ids());
  expect(one?.files.map((s) => s.name)).toEqual(['Two endings']);
  expect(readScenarios({ format: 'feynmann.rulepack' }, ids())).toBeNull();
  expect(readScenarios('grim1.abc', ids())).toBeNull();
});

test('a file may carry the rulepacks its scenarios are played with, read as any rulepack is', () => {
  const file = written({ ...scenarioFile(played()), packs: [MECHANISMS, { format: 'nonsense' }] }),
    packs = carriedPacks(file).map(revivePack);
  expect(packs.map((pack) => pack.ok)).toEqual([true, false]);
  expect(packs[0]!.ok && packs[0]!.pack.id).toBe('mechanisms');
  expect(carriedPacks(written(scenarioFile(played())))).toEqual([]);
  // The scenario beside them is read the same with or without.
  expect(readScenarios(file, ids())?.files[0]!.pack).toBe('mechanisms');
});

test('a choice of the Storyteller inside a step is part of the scenario, and comes back with it', () => {
  const at = worlds(CLOCKTOWER);
  let tree = emptyTree();
  for (const [name, character] of [
    ['Swe', 'sweetheart'],
    ['Gra', 'grandmother'],
    ['Imp', 'imp'],
  ] as const)
    tree = play(tree, { type: 'addPlayer', name, character });
  tree = play(play(tree, { type: 'clock', to: 'night' }), { type: 'clock', to: 'day' });
  const id = (name: string) => at(tree, tree.cursor).players.find((player) => player.name === name)!.id;
  tree = play(tree, { type: 'kill', player: id('Swe'), cause: { by: 'execution' } });
  const open = at(tree, tree.cursor).asked.find((ask) => ask.open && ask.part === 'death');
  expect(open).toBeDefined();
  tree = answer(tree, open!.key, [{ player: id('Gra') }]);
  expect(at(tree, tree.cursor).asked.find((ask) => ask.key === open!.key)?.open).toBe(false);
  expect(at(tree, tree.cursor).log).toContain('Gra is droisoned.');
  const scenario = { ...newScenario('s1', 'Sweetheart', 'clocktower', null, 5), tree },
    back = reviveScenario(written(scenarioFile(scenario)), ids())!;
  expect(back.tree).toEqual(tree);
  expect(at(back.tree, back.tree.cursor)).toEqual(at(tree, tree.cursor));
});

test('the blank rulepack draws an empty table and nothing else', () => {
  const at = worlds(BLANK);
  expect(at(emptyTree(), 'n0').players).toEqual([]);
  expect(revivePack(BLANK).ok).toBe(false); // it is never a file: one with no characters is refused
});

test('a later build of the same printing is an update; another printing is not', () => {
  const kept = { ...infoOf(MECHANISMS), variant: 'a', revision: 'r1' };
  expect(isUpdate(kept, { ...kept, revision: 'r2' })).toBe(true);
  expect(isUpdate(kept, { ...kept })).toBe(false);
  expect(isUpdate(kept, { ...kept, variant: 'b', revision: 'r2' })).toBe(false);
  expect(isUpdate(kept, { ...kept, id: 'other', revision: 'r2' })).toBe(false);
  expect(isUpdate(kept, { ...kept, revision: undefined })).toBe(false);
  // One kept from before builds were stamped is behind any stamped one.
  expect(isUpdate({ ...kept, revision: undefined }, { ...kept, revision: 'r2' })).toBe(true);
});
