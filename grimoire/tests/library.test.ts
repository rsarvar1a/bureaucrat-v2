import { describe, expect, test } from 'bun:test';
import {
  addFolder,
  bundleOf,
  bundleOfItems,
  copyItems,
  countGames,
  countIncoming,
  EMPTY,
  foldersIn,
  freeName,
  gamesIn,
  lockOrder,
  orderDiffers,
  reorderGames,
  TOP,
  moveItems,
  pathOf,
  placeImport,
  readImport,
  removeItems,
  reviveLibrary,
  search,
  within,
  type Library,
} from '../src/game/library';
import { addSeats, newGame, reviveGame } from '../src/game/reduce';
import { scriptTitle } from '../src/game/script';
import { infoOf } from '../src/pack/revive';
import { ct } from './packs';
import type { Game } from '../src/game/types';

const game = (name: string, at = 0): Game => ({ ...newGame(name, ct, at), id: name });
const record = (...games: Game[]) => Object.fromEntries(games.map((g) => [g.id, g]));
const ids = () => {
  let n = 0;
  return () => `new${++n}`;
};

// top: [a] / campaigns: [b] / campaigns/spring: [c, d] / empty
const games = record(game('a', 1), game('b', 2), game('c', 3), game('d', 4));
let library: Library = EMPTY;
library = addFolder(library, 'campaigns', 'Campaigns', null);
library = addFolder(library, 'spring', 'Spring', 'campaigns');
library = addFolder(library, 'empty', 'Empty', null);
library = moveItems(library, [{ kind: 'game', id: 'b' }], 'campaigns');
library = moveItems(
  library,
  [
    { kind: 'game', id: 'c' },
    { kind: 'game', id: 'd' },
  ],
  'spring',
);
const names = (list: { name: string }[]) => list.map((item) => item.name);

describe('the library', () => {
  test('a folder lists what is directly in it', () => {
    expect(names(foldersIn(library, null))).toEqual(['Campaigns', 'Empty']);
    expect(names(gamesIn(library, games, null))).toEqual(['a']);
    expect(names(gamesIn(library, games, 'spring'))).toEqual(['d', 'c']);
    expect(names(pathOf(library, 'spring'))).toEqual(['Campaigns', 'Spring']);
    expect(pathOf(library, null)).toEqual([]);
    expect(countGames(library, games, 'campaigns')).toBe(3);
    expect(countGames(library, games, 'empty')).toBe(0);
  });

  test('a folder made in one that is not there is made at the top', () => {
    expect(addFolder(EMPTY, 'x', 'X', 'nowhere').folders['x']!.parent).toBeNull();
  });

  test('moving', () => {
    const moved = moveItems(
      library,
      [
        { kind: 'folder', id: 'spring' },
        { kind: 'game', id: 'a' },
      ],
      'empty',
    );
    expect(names(pathOf(moved, 'spring'))).toEqual(['Empty', 'Spring']);
    expect(names(gamesIn(moved, games, 'empty'))).toEqual(['a']);
    expect(names(gamesIn(moveItems(moved, [{ kind: 'game', id: 'a' }], null), games, null))).toEqual(['a']);
  });

  test('a folder does not go inside itself, or anywhere that is not there', () => {
    expect(moveItems(library, [{ kind: 'folder', id: 'campaigns' }], 'spring')).toBe(library);
    expect(moveItems(library, [{ kind: 'folder', id: 'campaigns' }], 'campaigns')).toBe(library);
    expect(moveItems(library, [{ kind: 'game', id: 'a' }], 'nowhere')).toBe(library);
  });

  test('deleting a folder takes everything in it', () => {
    const removed = removeItems(library, Object.keys(games), [
      { kind: 'folder', id: 'campaigns' },
      { kind: 'game', id: 'a' },
    ]);
    expect(removed.games.sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(Object.keys(removed.library.folders)).toEqual(['empty']);
    expect(removed.library.places).toEqual({});
    expect([...within(library, 'campaigns')].sort()).toEqual(['campaigns', 'spring']);
  });

  test('copying a folder copies all beneath it under new ids', () => {
    const copied = copyItems(library, games, [{ kind: 'folder', id: 'campaigns' }], 'empty', ids(), 99);
    expect(names(copied.games).sort()).toEqual(['b', 'c', 'd']);
    expect(copied.games.every((g) => g.id.startsWith('new') && g.updatedAt === 99)).toBe(true);
    const all = { ...games, ...record(...copied.games) };
    const top = foldersIn(copied.library, 'empty');
    expect(names(top)).toEqual(['Campaigns']);
    expect(countGames(copied.library, all, top[0]!.id)).toBe(3);
    expect(countGames(copied.library, all, 'campaigns')).toBe(3);
  });

  test('a copy beside its original says so, and a folder copied into itself ends', () => {
    const beside = copyItems(
      library,
      games,
      [
        { kind: 'game', id: 'a' },
        { kind: 'folder', id: 'empty' },
      ],
      null,
      ids(),
    );
    expect(names(beside.games)).toEqual(['a (copy)']);
    expect(names(foldersIn(beside.library, null))).toEqual(['Campaigns', 'Empty', 'Empty (copy)']);
    const inside = copyItems(library, games, [{ kind: 'folder', id: 'campaigns' }], 'spring', ids());
    expect(inside.games).toHaveLength(3);
  });

  test('searching looks everywhere, at names, scripts and players', () => {
    const seated = { ...games, e: { ...addSeats(game('e', 5), ['Rosalind']), id: 'e' } };
    expect(names(search(library, seated, 'spr').folders)).toEqual(['Spring']);
    expect(names(search(library, seated, 'rosa').games)).toEqual(['e']);
    expect(
      names(search(library, seated, 'trouble brewing', (item) => scriptTitle(item.script, infoOf(ct).scripts)).games),
    ).toHaveLength(5);
    expect(search(library, seated, '  ')).toEqual({ folders: [], games: [] });
  });

  test('a free name', () => {
    expect(freeName('Game', ['Other'])).toBe('Game');
    expect(freeName('Game', ['Game', 'Game 2'])).toBe('Game 3');
  });
});

describe('files', () => {
  test('a folder goes out and comes back whole', () => {
    const out = JSON.parse(JSON.stringify(bundleOf(library, games, 'campaigns', 'Campaigns')));
    const read = readImport(out, reviveGame)!;
    expect(countIncoming(read)).toBe(3);
    const placed = placeImport(EMPTY, [], read, null, ids());
    const all = record(...placed.games);
    const [top] = foldersIn(placed.library, null);
    expect(top!.name).toBe('Campaigns');
    expect(names(gamesIn(placed.library, all, top!.id))).toEqual(['b']);
    expect(names(foldersIn(placed.library, top!.id))).toEqual(['Spring']);
    expect(placed.games.map((g) => g.id).sort()).toEqual(['b', 'c', 'd']);
  });

  test('what is already here comes in under a new id', () => {
    const read = readImport([games['a'], games['a']], reviveGame)!;
    const placed = placeImport(library, Object.keys(games), read, 'empty', ids());
    expect(placed.games.map((g) => g.id)).toEqual(['new1', 'new2']);
    expect(placed.library.places['new1']).toBe('empty');
  });

  test('a file may be a game, a folder, or a list of either, to any depth', () => {
    expect(countIncoming(readImport(games['a'], reviveGame)!)).toBe(1);
    const several = bundleOfItems(
      library,
      games,
      [
        { kind: 'game', id: 'a' },
        { kind: 'folder', id: 'spring' },
      ],
      'Chosen',
    );
    expect(several.games).toHaveLength(1);
    expect(names(several.folders)).toEqual(['Spring']);
    expect(countIncoming(readImport([several, [games['b']], 'junk', 7], reviveGame)!)).toBe(4);
    expect(readImport({ nothing: true }, reviveGame)).toBeNull();
    expect(readImport(['junk'], reviveGame)).toBeNull();
    expect(readImport(null, reviveGame)).toBeNull();
  });

  test('an empty folder is still a folder', () => {
    const read = readImport(bundleOf(library, games, 'empty', 'Empty'), reviveGame)!;
    expect(countIncoming(read)).toBe(0);
    expect(names(foldersIn(placeImport(EMPTY, [], read, null, ids()).library, null))).toEqual(['Empty']);
  });
});

describe('a library read back', () => {
  test('keeps what is sound and mends what is not', () => {
    const revived = reviveLibrary(
      {
        folders: {
          a: { id: 'a', name: 'A', parent: null },
          b: { id: 'b', name: 'B', parent: 'gone' },
          x: { id: 'x', name: 'X', parent: 'y' },
          y: { id: 'y', name: 'Y', parent: 'x' },
          bad: { id: 5 },
        },
        places: { g1: 'a', g2: 'gone', stranger: 'a' },
      },
      ['g1', 'g2'],
    );
    expect(Object.keys(revived.folders).sort()).toEqual(['a', 'b', 'x', 'y']);
    expect(revived.folders['b']!.parent).toBeNull();
    expect([revived.folders['x']!.parent, revived.folders['y']!.parent]).toContain(null);
    expect(pathOf(revived, 'x').length).toBeLessThanOrEqual(2);
    expect(revived.places).toEqual({ g1: 'a' });
    expect(reviveLibrary(undefined, [])).toEqual(EMPTY);
  });
});

describe("the order of a folder's games", () => {
  // Four games at the top, made in the order a, b, c, d; b was played last.
  const four = record(game('b', 1), game('a', 2), game('d', 3), { ...game('c', 4), updatedAt: 0 });
  const names = (lib: Library, sort?: Parameters<typeof gamesIn>[3]) => gamesIn(lib, four, null, sort).map((g) => g.id);

  test('by name, by when made and by when played, either way round', () => {
    expect(names(EMPTY)).toEqual(['d', 'a', 'b', 'c']);
    expect(names(EMPTY, { by: 'name', descending: false })).toEqual(['a', 'b', 'c', 'd']);
    expect(names(EMPTY, { by: 'name', descending: true })).toEqual(['d', 'c', 'b', 'a']);
    expect(names(EMPTY, { by: 'created', descending: false })).toEqual(['b', 'a', 'd', 'c']);
    expect(names(EMPTY, { by: 'updated', descending: false })).toEqual(['c', 'b', 'a', 'd']);
  });

  test('a game set down by hand takes its place in the list as it stood, and that becomes the order', () => {
    const byName = { by: 'name', descending: false } as const;
    const custom = { by: 'custom', descending: false } as const;
    // d before b, in a list sorted by name: a, d, b, c.
    const moved = reorderGames(EMPTY, four, ['d'], null, 'b', byName);
    expect(moved.order?.[TOP]).toEqual(['a', 'd', 'b', 'c']);
    expect(names(moved, custom)).toEqual(['a', 'd', 'b', 'c']);
    // Another sort only looks away from it.
    expect(names(moved, byName)).toEqual(['a', 'b', 'c', 'd']);
    // Last of all, and several at once in the order given.
    expect(names(reorderGames(moved, four, ['a'], null, null, custom), custom)).toEqual(['d', 'b', 'c', 'a']);
    expect(names(reorderGames(moved, four, ['c', 'a'], null, 'd', custom), custom)).toEqual(['c', 'a', 'd', 'b']);
    // A game the order has never seen comes first.
    const five = { ...four, e: game('e', 9) };
    expect(gamesIn(moved, five, null, custom).map((g) => g.id)).toEqual(['e', 'a', 'd', 'b', 'c']);
  });

  test('set down in another folder, a game moves there', () => {
    const withFolder = addFolder(EMPTY, 'f', 'F', null);
    const moved = reorderGames(withFolder, four, ['a', 'b'], 'f', null, { by: 'custom', descending: false });
    expect(moved.places).toEqual({ a: 'f', b: 'f' });
    expect(moved.order?.['f']).toEqual(['a', 'b']);
    expect(reorderGames(withFolder, four, ['a'], 'nowhere', null)).toBe(withFolder);
  });

  test('locking makes the order by hand whatever is shown, in every folder, and it survives being kept', () => {
    const withFolder = moveItems(addFolder(EMPTY, 'f', 'F', null), [{ kind: 'game', id: 'c' }], 'f');
    const locked = lockOrder(withFolder, four, { by: 'name', descending: true });
    expect(locked.order).toEqual({ [TOP]: ['d', 'b', 'a'], f: ['c'] });
    expect(orderDiffers(withFolder, four, { by: 'name', descending: true })).toBe(true);
    expect(orderDiffers(locked, four, { by: 'name', descending: true })).toBe(false);
    expect(orderDiffers(locked, four, { by: 'name', descending: false })).toBe(true);
    const kept = reviveLibrary(
      JSON.parse(JSON.stringify({ ...locked, order: { ...locked.order, gone: ['a'], f: ['c', 'zz', 7] } })),
      Object.keys(four),
    );
    expect(kept.order).toEqual({ [TOP]: ['d', 'b', 'a'], f: ['c'] });
    // Deleting a game leaves the order of the rest alone.
    expect(removeItems(locked, Object.keys(four), [{ kind: 'game', id: 'b' }]).library.order?.[TOP]).toEqual([
      'd',
      'b',
      'a',
    ]);
  });
});
