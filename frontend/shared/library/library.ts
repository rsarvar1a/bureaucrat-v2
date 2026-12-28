/**
 * Where a site keeps what its users make (the grimoire its games, Feynmann its scenarios): folders
 * within folders, as on a disk. A folder knows its parent and a file's place is the folder it is in;
 * neither is part of the file itself. All of this is pure: a store holds a `Library` beside its
 * files and these say what it becomes.
 */

/** What is kept: anything with an id, a name and two dates. */
export type Kept = { id: string; name: string; createdAt: number; updatedAt: number };
export type Folder = { id: string; name: string; parent: string | null };

/**
 * `places` is the folder each file is in; one not in it is at the top. `order` is the order the
 * user has put a folder's files in by hand (`TOP` for those in no folder): ids, first to last.
 */
export type Library = {
  folders: Record<string, Folder>;
  places: Record<string, string>;
  order?: Record<string, string[]>;
};

/** Where `order` keeps the files that are in no folder. */
export const TOP = '';

/**
 * How a folder's files are listed. `custom` is the order they were dragged into; choosing another
 * only looks away from it, and it is there to come back to.
 */
export type SortBy = 'name' | 'created' | 'updated' | 'custom';
export type Sort = { by: SortBy; descending: boolean };
export const DEFAULT_SORT: Sort = { by: 'updated', descending: true };
export const SORTS: readonly SortBy[] = ['name', 'created', 'updated', 'custom'];

/** A file or a folder, as something chosen, moved, copied or deleted. */
export type Item = { kind: 'file' | 'folder'; id: string };

export const EMPTY: Library = { folders: {}, places: {} };

type Files<T> = Record<string, T>;

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });

export const placeOf = (library: Library, fileId: string): string | null => library.places[fileId] ?? null;

/** The folders directly in one, by name: a folder has no dates, so only a sort by name can turn them round. */
export const foldersIn = (library: Library, parent: string | null, sort: Sort = DEFAULT_SORT): Folder[] => {
  const folders = Object.values(library.folders)
    .filter((folder) => folder.parent === parent)
    .sort(byName);
  return sort.by === 'name' && sort.descending ? folders.reverse() : folders;
};

/**
 * The files directly in a folder, the latest changed first unless told otherwise. In the order
 * made by hand, a file the order does not know (a new one) comes before those it does.
 */
export const filesIn = <T extends Kept>(
  library: Library,
  files: Files<T>,
  parent: string | null,
  sort: Sort = DEFAULT_SORT,
): T[] => {
  const here = Object.values(files).filter((file) => placeOf(library, file.id) === parent);
  const latest = (a: T, b: T) => b.updatedAt - a.updatedAt;
  if (sort.by === 'custom') {
    const at = new Map((library.order?.[parent ?? TOP] ?? []).map((id, index) => [id, index]));
    return here.sort((a, b) => (at.get(a.id) ?? -1) - (at.get(b.id) ?? -1) || latest(a, b));
  }
  const rising: Record<Exclude<SortBy, 'custom'>, (a: T, b: T) => number> = {
    name: byName,
    created: (a, b) => a.createdAt - b.createdAt,
    updated: (a, b) => a.updatedAt - b.updatedAt,
  };
  const order = rising[sort.by];
  return here.sort((a, b) => (sort.descending ? order(b, a) : order(a, b)) || latest(a, b));
};

/**
 * Files set down in a folder at a place of the user's choosing: before `before`, or last. The
 * folder's order by hand becomes what was on the screen (its files as `sort` lists them) with
 * these moved, so a drag in a sorted list starts from that list and not from an older order.
 */
export const reorderFiles = <T extends Kept>(
  library: Library,
  files: Files<T>,
  ids: readonly string[],
  to: string | null,
  before: string | null,
  sort: Sort = DEFAULT_SORT,
): Library => {
  if (to !== null && !library.folders[to]) return library;
  const moving = ids.filter((id) => files[id]);
  if (moving.length === 0) return library;
  const rest = filesIn(library, files, to, sort)
    .map((file) => file.id)
    .filter((id) => !moving.includes(id));
  const at = before === null ? -1 : rest.indexOf(before);
  const order = at < 0 ? [...rest, ...moving] : [...rest.slice(0, at), ...moving, ...rest.slice(at)];
  const moved = moveItems(
    library,
    moving.map((id) => ({ kind: 'file', id })),
    to,
  );
  return { ...moved, order: { ...moved.order, [to ?? TOP]: order } };
};

/** Whether `sort` lists any folder's files in another order than the one made by hand. */
export const orderDiffers = <T extends Kept>(library: Library, files: Files<T>, sort: Sort): boolean =>
  [null, ...Object.keys(library.folders)].some((parent) => {
    const kept = filesIn(library, files, parent, { by: 'custom', descending: false });
    return filesIn(library, files, parent, sort).some((file, index) => file.id !== kept[index]?.id);
  });

/** Every folder's order by hand made what `sort` shows of it: the list as it stands, kept. */
export const lockOrder = <T extends Kept>(library: Library, files: Files<T>, sort: Sort): Library => ({
  ...library,
  order: Object.fromEntries(
    [null, ...Object.keys(library.folders)].map((parent) => [
      parent ?? TOP,
      filesIn(library, files, parent, sort).map((file) => file.id),
    ]),
  ),
});

/** The way down to a folder from the top, itself last. */
export const pathOf = (library: Library, id: string | null): Folder[] => {
  const path: Folder[] = [];
  for (let at = id; at !== null && path.length < 64; ) {
    const folder = library.folders[at];
    if (!folder || path.includes(folder)) break;
    path.unshift(folder);
    at = folder.parent;
  }
  return path;
};

/** A folder and every folder beneath it. */
export const within = (library: Library, id: string): Set<string> => {
  const found = new Set([id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const folder of Object.values(library.folders))
      if (folder.parent !== null && found.has(folder.parent) && !found.has(folder.id)) {
        found.add(folder.id);
        grew = true;
      }
  }
  return found;
};

/** How many files a folder holds, however deep. */
export const countFiles = (library: Library, files: Files<unknown>, id: string): number => {
  const inside = within(library, id);
  return Object.keys(files).filter((fileId) => inside.has(library.places[fileId] ?? '')).length;
};

/** A name nothing beside it has: `wanted`, or `wanted 2`, `wanted 3` and so on. */
export const freeName = (wanted: string, taken: Iterable<string>): string => {
  const names = new Set(taken);
  if (!names.has(wanted)) return wanted;
  for (let n = 2; ; n++) if (!names.has(`${wanted} ${n}`)) return `${wanted} ${n}`;
};

export const addFolder = (library: Library, id: string, name: string, parent: string | null): Library => ({
  ...library,
  folders: {
    ...library.folders,
    [id]: { id, name, parent: parent !== null && library.folders[parent] ? parent : null },
  },
});

export const renameFolder = (library: Library, id: string, name: string): Library => {
  const folder = library.folders[id];
  return folder ? { ...library, folders: { ...library.folders, [id]: { ...folder, name } } } : library;
};

const put = (places: Record<string, string>, fileId: string, to: string | null): Record<string, string> => {
  const next = { ...places };
  if (to === null) delete next[fileId];
  else next[fileId] = to;
  return next;
};

/** Moves files and folders into a folder (null is the top). A folder does not go inside itself. */
export const moveItems = (library: Library, items: readonly Item[], to: string | null): Library => {
  if (to !== null && !library.folders[to]) return library;
  let next = library;
  for (const item of items) {
    if (item.kind === 'file') next = { ...next, places: put(next.places, item.id, to) };
    else {
      const folder = next.folders[item.id];
      if (!folder || folder.parent === to || (to !== null && within(next, item.id).has(to))) continue;
      next = { ...next, folders: { ...next.folders, [item.id]: { ...folder, parent: to } } };
    }
  }
  return next;
};

/** Takes folders and files away. `files` is every file that went: those named, and all in the folders. */
export const removeItems = (
  library: Library,
  fileIds: readonly string[],
  items: readonly Item[],
): { library: Library; files: string[] } => {
  const gone = new Set<string>();
  for (const item of items)
    if (item.kind === 'folder' && library.folders[item.id]) for (const id of within(library, item.id)) gone.add(id);
  const files = new Set(items.filter((item) => item.kind === 'file').map((item) => item.id));
  for (const id of fileIds) if (gone.has(library.places[id] ?? '')) files.add(id);
  const folders = Object.fromEntries(Object.entries(library.folders).filter(([id]) => !gone.has(id)));
  const places = Object.fromEntries(Object.entries(library.places).filter(([id]) => !files.has(id)));
  return { library: { ...library, folders, places }, files: [...files].filter((id) => fileIds.includes(id)) };
};

/**
 * Copies files and folders into a folder, everything beneath a folder with it. `files` are the
 * copies to add. A copy set down beside what it was made from says so in its name.
 */
export const copyItems = <T extends Kept>(
  library: Library,
  files: Files<T>,
  items: readonly Item[],
  to: string | null,
  makeId: () => string,
  now = Date.now(),
): { library: Library; files: T[] } => {
  let next = library;
  const made: T[] = [];
  const copyFile = (file: T, into: string | null, name = file.name) => {
    const copy: T = { ...file, id: makeId(), name, createdAt: now, updatedAt: now };
    made.push(copy);
    next = { ...next, places: put(next.places, copy.id, into) };
  };
  const copyFolder = (folder: Folder, into: string | null, name = folder.name) => {
    const id = makeId();
    // What is in it is read from the library as it was, so a folder copied into itself ends.
    const inside = { folders: foldersIn(library, folder.id), files: filesIn(library, files, folder.id) };
    next = addFolder(next, id, name, into);
    for (const file of inside.files) copyFile(file, id);
    for (const child of inside.folders) copyFolder(child, id);
  };
  for (const item of items) {
    if (item.kind === 'file') {
      const file = files[item.id];
      if (file) copyFile(file, to, placeOf(library, file.id) === to ? `${file.name} (copy)` : file.name);
    } else {
      const folder = library.folders[item.id];
      if (folder) copyFolder(folder, to, folder.parent === to ? `${folder.name} (copy)` : folder.name);
    }
  }
  return { library: next, files: made };
};

/**
 * Every folder and file, anywhere, that a search finds: by name, and a file by whatever else
 * `textOf` says of it (the grimoire: a game's script and its players).
 */
export const search = <T extends Kept>(
  library: Library,
  files: Files<T>,
  query: string,
  textOf: (file: T) => string = () => '',
): { folders: Folder[]; files: T[] } => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  if (words.length === 0) return { folders: [], files: [] };
  return {
    folders: Object.values(library.folders)
      .filter((folder) => has(folder.name))
      .sort(byName),
    files: Object.values(files)
      .filter((file) => has(file.name + '\n' + textOf(file)))
      .sort((a, b) => b.updatedAt - a.updatedAt),
  };
};

/* ---- files ------------------------------------------------------------ */

/** A folder with all that is in it, all the way down. */
export type Bundle<T> = { name: string; folders: Bundle<T>[]; files: T[] };

/**
 * How a site writes a folder as a file: what the file calls itself, and the key its files are
 * under (the grimoire's `grimoire.folder` keeps them under `games`).
 */
export type Shape = { format: string; holds: string };

/** A folder (null is everything) with what is in it. */
export const bundleOf = <T extends Kept>(
  library: Library,
  files: Files<T>,
  id: string | null,
  name: string,
): Bundle<T> => ({
  name,
  folders: foldersIn(library, id).map((folder) => bundleOf(library, files, folder.id, folder.name)),
  files: filesIn(library, files, id),
});

/** Several chosen things as one folder. */
export const bundleOfItems = <T extends Kept>(
  library: Library,
  files: Files<T>,
  items: readonly Item[],
  name: string,
): Bundle<T> => ({
  name,
  folders: items.flatMap((item) => {
    const folder = item.kind === 'folder' ? library.folders[item.id] : undefined;
    return folder ? [bundleOf(library, files, folder.id, folder.name)] : [];
  }),
  files: items.flatMap((item) => (item.kind === 'file' && files[item.id] ? [files[item.id]!] : [])),
});

/** Every file in a bundle, however deep. */
export const filesOfBundle = <T>(bundle: Bundle<T>): T[] => [...bundle.files, ...bundle.folders.flatMap(filesOfBundle)];

/** A bundle as the file a site writes; `write` says how one of its files is written. */
export const bundleFile = <T>(
  shape: Shape,
  bundle: Bundle<T>,
  write: (file: T) => unknown = (file) => file,
): Record<string, unknown> => ({
  format: shape.format,
  version: 1,
  name: bundle.name,
  folders: bundle.folders.map((folder) => bundleFile(shape, folder, write)),
  [shape.holds]: bundle.files.map(write),
});

/** What a file holds, read but not yet put anywhere. */
export type Incoming<T> = { files: T[]; folders: ({ name: string } & Incoming<T>)[] };

const MAX_DEPTH = 32;

/**
 * Reads whatever a site exported: one of its files, a folder, or a list of either, to any depth.
 * `revive` is what makes a file of a stranger's JSON. Null when nothing in it is a file or a folder.
 */
export const readImport = <T>(
  shape: Shape,
  raw: unknown,
  revive: (raw: unknown) => T | null,
  depth = 0,
): Incoming<T> | null => {
  if (!raw || typeof raw !== 'object' || depth > MAX_DEPTH) return null;
  if (Array.isArray(raw)) {
    const parts = raw.map((part) => readImport(shape, part, revive, depth + 1)).filter((part) => part !== null);
    if (parts.length === 0) return null;
    return { files: parts.flatMap((part) => part.files), folders: parts.flatMap((part) => part.folders) };
  }
  const record = raw as Record<string, unknown>;
  if (record['format'] === shape.format) {
    const folders = record['folders'],
      held = record[shape.holds];
    const inside = readImport(
      shape,
      [...(Array.isArray(folders) ? folders : []), ...(Array.isArray(held) ? held : [])],
      revive,
      depth + 1,
    ) ?? { files: [], folders: [] };
    return {
      files: [],
      folders: [{ name: typeof record['name'] === 'string' ? record['name'] : 'Imported', ...inside }],
    };
  }
  const file = revive(raw);
  return file ? { files: [file], folders: [] } : null;
};

/** How many files a read file holds. */
export const countIncoming = (incoming: Incoming<unknown>): number =>
  incoming.files.length + incoming.folders.reduce((sum, folder) => sum + countIncoming(folder), 0);

/**
 * Sets a read file down in a folder. A file whose id is already here, or came twice, is given a
 * new one, so nothing is ever overwritten.
 */
export const placeImport = <T extends Kept>(
  library: Library,
  taken: Iterable<string>,
  incoming: Incoming<T>,
  to: string | null,
  makeId: () => string,
): { library: Library; files: T[] } => {
  const ids = new Set(taken);
  const made: T[] = [];
  let next = library;
  const place = (part: Incoming<T>, into: string | null) => {
    for (const file of part.files) {
      const mine = ids.has(file.id) ? { ...file, id: makeId() } : file;
      ids.add(mine.id);
      made.push(mine);
      next = { ...next, places: put(next.places, mine.id, into) };
    }
    for (const folder of part.folders) {
      const id = makeId();
      next = addFolder(next, id, folder.name, into);
      place(folder, id);
    }
  };
  place(incoming, to !== null && library.folders[to] ? to : null);
  return { library: next, files: made };
};

/** A library read back from storage: folders with a name and a parent that is there, places that are real. */
export const reviveLibrary = (raw: unknown, fileIds: Iterable<string>): Library => {
  const record = (raw && typeof raw === 'object' ? raw : {}) as {
    folders?: unknown;
    places?: unknown;
    order?: unknown;
  };
  const folders: Record<string, Folder> = {};
  for (const value of Object.values(
    (record.folders && typeof record.folders === 'object' ? record.folders : {}) as object,
  )) {
    const folder = value as Partial<Folder> | null;
    if (folder && typeof folder.id === 'string' && typeof folder.name === 'string')
      folders[folder.id] = {
        id: folder.id,
        name: folder.name,
        parent: typeof folder.parent === 'string' ? folder.parent : null,
      };
  }
  // A parent that is missing, or a ring of folders each inside the next, is brought up to the top.
  for (const folder of Object.values(folders)) {
    const seen = new Set<string>();
    let at: string | null = folder.id;
    while (at !== null && folders[at] && !seen.has(at)) {
      seen.add(at);
      at = folders[at]!.parent;
    }
    if (at !== null) folders[folder.id] = { ...folder, parent: null };
  }
  const files = new Set(fileIds);
  const places: Record<string, string> = {};
  for (const [fileId, place] of Object.entries(
    (record.places && typeof record.places === 'object' ? record.places : {}) as object,
  ))
    if (files.has(fileId) && typeof place === 'string' && folders[place]) places[fileId] = place;
  // An order is kept for a folder that is there, and of it only the files that are.
  const order: Record<string, string[]> = {};
  for (const [key, ids] of Object.entries(
    (record.order && typeof record.order === 'object' ? record.order : {}) as object,
  ))
    if ((key === TOP || folders[key]) && Array.isArray(ids))
      order[key] = [...new Set(ids.filter((id): id is string => typeof id === 'string' && files.has(id)))];
  return Object.keys(order).length ? { folders, places, order } : { folders, places };
};
