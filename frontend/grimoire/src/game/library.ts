import {
  bundleFile,
  bundleOf as bundle,
  bundleOfItems as bundleItems,
  readImport as read,
  search as find,
  type Folder,
  type Incoming as Read,
  type Item,
  type Library,
  type Shape,
} from '@shared/library/library';
import type { Game } from './types';

/**
 * Where the games are kept: folders within folders, as on a disk. How that works is shared with
 * Feynmann (`frontend/shared/library`), which keeps its scenarios the same way; what is here is
 * what is the grimoire's own: how a folder of games is written as a file, and what a search reads
 * of a game.
 */
export {
  addFolder,
  copyItems,
  countFiles,
  countIncoming,
  DEFAULT_SORT,
  EMPTY,
  filesIn,
  foldersIn,
  freeName,
  lockOrder,
  moveItems,
  orderDiffers,
  pathOf,
  placeImport,
  placeOf,
  removeItems,
  renameFolder,
  reorderFiles,
  reviveLibrary,
  SORTS,
  TOP,
  within,
  type Folder,
  type Item,
  type Library,
  type Sort,
  type SortBy,
} from '@shared/library/library';

type Games = Record<string, Game>;

/** A folder as a file: its games and its folders, all the way down. A game alone is a file of just the game. */
export type Bundle = { format: 'grimoire.folder'; version: 1; name: string; folders: Bundle[]; games: Game[] };
const GAMES: Shape = { format: 'grimoire.folder', holds: 'games' };

/** A folder (null is everything) as a file. */
export const bundleOf = (library: Library, games: Games, id: string | null, name: string): Bundle =>
  bundleFile(GAMES, bundle(library, games, id, name)) as Bundle;

/** Several chosen things as one file. */
export const bundleOfItems = (library: Library, games: Games, items: readonly Item[], name: string): Bundle =>
  bundleFile(GAMES, bundleItems(library, games, items, name)) as Bundle;

/** Every game in a folder file, however deep. */
export const gamesOfBundle = (file: Bundle): Game[] => [...file.games, ...file.folders.flatMap(gamesOfBundle)];

/** What a file holds, read but not yet put anywhere. */
export type Incoming = Read<Game>;

/**
 * Reads whatever was exported from here: a game, a folder, or a list of either, to any depth.
 * `revive` is what makes a game of a stranger's JSON. Null when nothing in it is a game or a folder.
 */
export const readImport = (raw: unknown, revive: (raw: unknown) => Game | null): Incoming | null =>
  read(GAMES, raw, revive);

/** What a search finds a game by beside its name: its script (`scriptOf` says what it is called) and its players. */
export const textOf =
  (scriptOf: (game: Game) => string) =>
  (game: Game): string =>
    [scriptOf(game), ...game.seats.map((seat) => seat.name)].join('\n');

/** Every folder and game, anywhere, that a search finds. */
export const search = (
  library: Library,
  games: Games,
  query: string,
  scriptOf: (game: Game) => string = () => '',
): { folders: Folder[]; games: Game[] } => {
  const found = find(library, games, query, textOf(scriptOf));
  return { folders: found.folders, games: found.files };
};
