// A shelf: files of one kind with the folders they are kept in, and what the pane (`Files.tsx`)
// asks to have done to them, as functions over wherever a site keeps the two. Pure but for the
// getters and setters it is handed.

import {
  addFolder,
  copyItems,
  countIncoming,
  EMPTY,
  filesIn,
  foldersIn,
  freeName,
  lockOrder,
  moveItems,
  placeImport,
  removeItems,
  renameFolder,
  reorderFiles,
  reviveLibrary,
  type Incoming,
  type Item,
  type Kept,
  type Library,
  type Sort,
} from './library';

export type Shelf<T extends Kept> = { files: Record<string, T>; library: Library };
export const emptyShelf = <T extends Kept>(): Shelf<T> => ({ files: {}, library: EMPTY });

/** A shelf read back from storage: the files that are still files, and a library of them alone. */
export const reviveShelf = <T extends Kept>(raw: unknown, revive: (one: unknown) => T | null): Shelf<T> => {
  const saved = (raw && typeof raw === 'object' ? raw : {}) as { files?: unknown; library?: unknown },
    files: Record<string, T> = {};
  for (const one of Object.values((saved.files && typeof saved.files === 'object' ? saved.files : {}) as object)) {
    const file = revive(one);
    if (file) files[file.id] = file;
  }
  return { files, library: reviveLibrary(saved.library, Object.keys(files)) };
};

type Seen<T extends Kept> = () => { files: Record<string, T>; library: Library };

/** The names taken in a folder, by files and folders alike. */
export const namesIn = <T extends Kept>(
  files: Record<string, T>,
  library: Library,
  folder: string | null,
): string[] => [
  ...filesIn(library, files, folder).map((file) => file.name),
  ...foldersIn(library, folder).map((other) => other.name),
];

/**
 * The half of the pane's work that is about folders and places, the same whatever is kept: a kind
 * whose files live elsewhere (themes in the settings, rulepacks in IndexedDB) keeps only a library
 * of them and does the rest itself.
 */
export const folderActs = <T extends Kept>(
  see: Seen<T>,
  setLibrary: (library: Library) => void,
  newId: () => string,
) => ({
  addFolder: (parent: string | null) => {
    const { files, library } = see(),
      id = newId(),
      name = freeName('New folder', namesIn(files, library, parent));
    setLibrary(addFolder(library, id, name, parent));
    return { id, name };
  },
  renameFolder: (id: string, name: string) => setLibrary(renameFolder(see().library, id, name)),
  move: (items: readonly Item[], to: string | null) => setLibrary(moveItems(see().library, items, to)),
  reorder: (ids: readonly string[], to: string | null, before: string | null, sort: Sort) =>
    setLibrary(reorderFiles(see().library, see().files, ids, to, before, sort)),
  lockOrder: (sort: Sort) => setLibrary(lockOrder(see().library, see().files, sort)),
});

/** All of it, for a kind whose files are the shelf's own. */
export const shelfActs = <T extends Kept>(
  see: () => Shelf<T>,
  set: (shelf: Shelf<T>) => void,
  newId: () => string,
) => ({
  ...folderActs(see, (library) => set({ ...see(), library }), newId),
  rename: (id: string, name: string) => {
    const shelf = see(),
      file = shelf.files[id];
    if (file) set({ ...shelf, files: { ...shelf.files, [id]: { ...file, name } } });
  },
  copy: (items: readonly Item[], to: string | null): Item[] => {
    const shelf = see(),
      before = new Set(Object.keys(shelf.library.folders)),
      copied = copyItems(shelf.library, shelf.files, items, to, newId);
    set({
      files: { ...shelf.files, ...Object.fromEntries(copied.files.map((file) => [file.id, file])) },
      library: copied.library,
    });
    return [
      ...foldersIn(copied.library, to)
        .filter((folder) => !before.has(folder.id))
        .map((folder): Item => ({ kind: 'folder', id: folder.id })),
      ...copied.files
        .filter((file) => (copied.library.places[file.id] ?? null) === to)
        .map((file): Item => ({ kind: 'file', id: file.id })),
    ];
  },
  remove: (items: readonly Item[]) => {
    const shelf = see(),
      removed = removeItems(shelf.library, Object.keys(shelf.files), items),
      files = { ...shelf.files };
    for (const id of removed.files) delete files[id];
    set({ files, library: removed.library });
  },
  /** Puts one file on the shelf, in a folder, under a name no other there has. */
  put: (file: T, folder: string | null = null): T => {
    const shelf = see(),
      named = { ...file, name: freeName(file.name, namesIn(shelf.files, shelf.library, folder)) };
    set({
      files: { ...shelf.files, [named.id]: named },
      library: moveItems(shelf.library, [{ kind: 'file', id: named.id }], folder),
    });
    return named;
  },
  /** Sets down what a file held; answers how many came in. */
  place: (incoming: Incoming<T>, to: string | null): number => {
    const shelf = see(),
      placed = placeImport(shelf.library, Object.keys(shelf.files), incoming, to, newId);
    set({
      files: { ...shelf.files, ...Object.fromEntries(placed.files.map((file) => [file.id, file])) },
      library: placed.library,
    });
    return countIncoming(incoming);
  },
});
