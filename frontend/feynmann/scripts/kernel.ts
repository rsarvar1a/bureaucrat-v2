// Makes the Kernel verification archive: one file, a folder of scenarios all the way down, that
// Feynmann imports as it does any folder. It is made of the engine's own tests. Each test that lays a
// table (tests/clocktower.ts) keeps it as the tree the app replays, and files it where its file says
// (tests/kernel.ts): Propositions are the cases with a ruling or a proof behind them, Microprops the
// small ones that hold one mechanism to one outcome.
//
// The tests are run first, and nothing is written unless every one passes. Each scenario is then
// replayed with the rulepack the site carries, and must come to the state its test held it to: so the
// archive is checked twice, by the tests against the encodings and here against the pack as built.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import type { Bundle } from '@shared/library/library';
import { worlds } from '../src/engine/tree';
import { infoOf, revivePack } from '../src/pack/types';
import { folderFile, type Scenario } from '../src/scenario';
import { digest } from '../tests/digest';
import type { Proved } from '../tests/kernel';
import { FIRST_NIGHT, OTHER_NIGHTS } from '../tests/night-order';
import { wordingFaults } from './wording';

const HERE = new URL('../', import.meta.url).pathname,
  PACK = HERE + 'public/packs/clocktower.feynmann.json',
  OUT = HERE + 'public/kernel/',
  NAME = 'Kernel verification';
/** The files that file propositions, in the order their folders are to stand. */
const FILES = [
  'propositions',
  'steps',
  'delegates',
  'storyteller',
  'jinxes',
  'rules',
  'lawful',
  'characters',
  'functioning',
  'every',
];

const built = Bun.file(PACK);
if (!(await built.exists())) {
  console.error("Build the site's packs first: bun run feynmann:packs");
  process.exit(1);
}
const read = revivePack(await built.json());
if (!read.ok) {
  console.error('The pack the site carries does not read: ' + read.reason);
  process.exit(1);
}
const pack = read.pack;

// A scenario is only as right as the parts it runs: each ability is first held to its own words.
const wording = wordingFaults(pack);
if (wording.faults.length > 0) {
  console.error('These abilities are not encoded as their words say:');
  for (const fault of wording.faults) console.error('  ' + fault);
  console.error('Nothing is written.');
  process.exit(1);
}

// The night is stepped in the order of its sheet (S5), so the tests' order has to be the pack's.
const sameOrder = (a: string[], b: string[] | undefined) => b !== undefined && a.join(' ') === b.join(' ');
if (!sameOrder(FIRST_NIGHT, pack.night?.first) || !sameOrder(OTHER_NIGHTS, pack.night?.other)) {
  console.error("The tests' night order (tests/night-order.ts) is not the pack's. Nothing is written.");
  process.exit(1);
}

const kept = mkdtempSync(tmpdir() + '/kernel-');
const ran = Bun.spawnSync(['bun', 'test', ...FILES.map((file) => 'tests/' + file + '.test.ts')], {
  cwd: HERE,
  env: { ...process.env, KERNEL_OUT: kept },
  stdout: 'pipe',
  stderr: 'pipe',
});
const said = ran.stdout.toString() + ran.stderr.toString(),
  tally = (word: string) => Number(new RegExp('(\\d+) ' + word).exec(said)?.[1] ?? 0);
if (ran.exitCode !== 0) {
  console.error(said.split('\n').slice(-40).join('\n'));
  console.error('The tests do not pass: nothing is written.');
  rmSync(kept, { recursive: true, force: true });
  process.exit(1);
}

const proved: Proved[] = [];
for (const file of FILES) proved.push(...((await Bun.file(kept + '/' + file + '.json').json()) as Proved[]));
rmSync(kept, { recursive: true, force: true });

const hash = (text: string): string => {
  let h = 5381;
  for (let at = 0; at < text.length; at += 1) h = ((h << 5) + h + text.charCodeAt(at)) >>> 0;
  return h.toString(36);
};
const now = Date.now(),
  at = worlds(pack),
  root: Bundle<Scenario> = { name: NAME, folders: [], files: [] },
  folder = (path: string[]): Bundle<Scenario> => {
    let here = root;
    for (const name of path) {
      let next = here.folders.find((f) => f.name === name);
      if (!next) {
        next = { name, folders: [], files: [] };
        here.folders.push(next);
      }
      here = next;
    }
    return here;
  };

const wrong: string[] = [],
  ids = new Set<string>(),
  called = new Set<string>(),
  seated = new Set<string>();
let steps = 0;
for (const one of proved) {
  // A test may lay several tables: the case, and the cases it is set against.
  const tables = one.tables.filter((table) => Object.keys(table.tree.nodes).length > 1);
  tables.forEach((table, n) => {
    const name = (tables.length > 1 ? one.name + ' (' + (n + 1) + ' of ' + tables.length + ')' : one.name).slice(
      0,
      120,
    );
    let id = 'kernel-' + hash(one.path.join('/') + '/' + one.name + '/' + n);
    while (ids.has(id)) id += 'x';
    ids.add(id);
    const world = at(table.tree, table.tree.cursor);
    if (digest(world) !== table.came) wrong.push(one.path.join(' / ') + ' / ' + name);
    steps += Object.keys(table.tree.nodes).length - 1;
    // What the scenarios other than the carried-through ones exercise, for the count below.
    if (one.file !== 'every') {
      for (const p of world.players) if (p.character) seated.add(p.character);
      for (const x of world.instances) {
        seated.add(x.jinx ?? x.ability);
        for (const line of world.record)
          if ((line.event === 'called' || line.event === 'chose') && line.instance === x.id)
            called.add((x.jinx ?? x.ability) + (x.delegate ? '.' + x.delegate : '') + '/' + line.part);
      }
    }
    folder(one.path).files.push({ id, name, createdAt: now, updatedAt: now, pack: pack.id, tree: table.tree });
  });
}
if (wrong.length > 0) {
  console.error('Replayed with the pack the site carries, these do not come to what their tests held them to:');
  for (const name of wrong) console.error('  ' + name);
  process.exit(1);
}

// Propositions stand in the order they were written, numbered; the rest by name.
const numbered = root.folders.find((f) => f.name === 'Propositions');
if (numbered) numbered.folders = numbered.folders.map((f, n) => ({ ...f, name: n + 1 + '. ' + f.name }));
const count = (b: Bundle<Scenario>): number => b.files.length + b.folders.reduce((sum, f) => sum + count(f), 0);

const info = infoOf(pack),
  file = {
    ...folderFile(root),
    about: {
      made: new Date(now).toISOString(),
      pack: { id: pack.id, revision: info.revision ?? null },
      tests: { passed: tally('pass'), failed: tally('fail'), files: FILES.map((f) => 'tests/' + f + '.test.ts') },
      scenarios: count(root),
      steps,
    },
  };
await Bun.write(OUT + NAME + '.feynmann.json', JSON.stringify(file));

const parts = pack.characters.flatMap((c) => [
    ...(c.parts ?? []).map((p) => c.id + '/' + p.id),
    ...(c.delegates ?? []).flatMap((d) => d.parts.map((p) => c.id + '.' + d.id + '/' + p.id)),
  ]),
  jinxed = (pack.jinxes ?? []).map((j) => j.id);
console.log('Wrote ' + OUT + NAME + '.feynmann.json');
console.log(
  '  ' +
    tally('pass') +
    ' tests passed; ' +
    count(root) +
    ' scenarios, ' +
    steps +
    ' steps, each replayed with ' +
    pack.id +
    ' ' +
    (info.revision ?? ''),
);
for (const top of root.folders) {
  console.log('  ' + top.name + ': ' + count(top));
  for (const sub of top.folders)
    console.log(
      '    ' +
        sub.name +
        ': ' +
        count(sub) +
        (sub.folders.length ? ' (' + sub.folders.map((f) => f.name + ' ' + count(f)).join(', ') + ')' : ''),
    );
}
const bare = pack.characters.filter((c) => !seated.has(c.id)).map((c) => c.id),
  unrun = parts.filter((key) => !called.has(key)),
  unheld = jinxed.filter((id) => !seated.has(id) && !(pack.jinxes ?? []).find((j) => j.id === id)?.alters?.length);
console.log(
  '  Outside the carried-through ones: ' +
    (pack.characters.length - bare.length) +
    ' of ' +
    pack.characters.length +
    ' characters are at a table, ' +
    (parts.length - unrun.length) +
    ' of ' +
    parts.length +
    ' parts are called or chosen in.',
);
if (process.argv.includes('--gaps')) {
  console.log('  Characters at no table: ' + bare.join(', '));
  console.log('  Parts never called: ' + unrun.join(', '));
  console.log('  Jinxes with parts never held: ' + unheld.join(', '));
}
