// The engine's tests are also what the Kernel verification archive is made of (scripts/kernel.ts). A
// test file takes its `test` from here and says where its propositions are filed. Every table a
// passing test lays is then a scenario: the tree the app would replay, with what it came to. Nothing
// is written unless KERNEL_OUT names a folder.

import { afterAll, test as plain } from 'bun:test';
import type { Tree } from '../src/engine/tree';
import type { World } from '../src/engine/types';
import { digest } from './digest';

/** A table as a test lays it: the steps taken, and the world they come to. */
type Laid = { tree: Tree; world: World };
/** A test that passed: where it is filed, what it claims, and each table it laid with the state that came to. */
export type Proved = { path: string[]; name: string; file: string; tables: { tree: Tree; came: string }[] };

let laying: Laid[] | null = null;
/** A table says it has been laid; it belongs to the test that is running. */
export const opened = (table: Laid): void => {
  laying?.push(table);
};

/**
 * The `test` of one file, filed under `root`. `section` names the folder beneath it for the tests
 * that follow, and `at` files them somewhere else altogether.
 */
export const props = (file: string, ...root: string[]) => {
  let path = root;
  const proved: Proved[] = [],
    out = process.env['KERNEL_OUT'];
  if (out)
    afterAll(async () => {
      await Bun.write(out + '/' + file + '.json', JSON.stringify(proved));
    });
  const test = (name: string, body: () => void): void => {
    const filed = path;
    plain(name, () => {
      const mine: Laid[] = [];
      laying = mine;
      try {
        body();
      } finally {
        laying = null;
      }
      proved.push({
        path: filed,
        name,
        file,
        tables: mine.map((table) => ({ tree: table.tree, came: digest(table.world) })),
      });
    });
  };
  return Object.assign(test, {
    todo: plain.todo,
    section: (...names: string[]): void => {
      path = [...root, ...names];
    },
    at: (...to: string[]): void => {
      path = to;
    },
  });
};
