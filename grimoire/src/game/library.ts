import type { Game } from './types';

/**
 * Where the games are kept: folders within folders, as on a disk. A folder knows its parent and a
 * game's place is the folder it is in; neither is part of a `Game`, which is only the table. All
 * of this is pure: the store holds a `Library` beside its games and these say what it becomes.
 */
export type Folder = { id: string; name: string; parent: string | null };

/**
 * `places` is the folder each game is in; a game not in it is at the top. `order` is the order
 * the user has put a folder's games in by hand (`TOP` for those in no folder): ids, first to last.
 */
export type Library = {
  folders: Record<string, Folder>;
  places: Record<string, string>;
  order?: Record<string, string[]>;
};

/** Where `order` keeps the games that are in no folder. */
export const TOP = '';

/**
 * How a folder's games are listed. `custom` is the order they were dragged into; choosing another
 * only looks away from it, and it is there to come back to.
 */
export type SortBy = 'name' | 'created' | 'updated' | 'custom';
export type Sort = { by: SortBy; descending: boolean };
export const DEFAULT_SORT: Sort = { by: 'updated', descending: true };
export const SORTS: readonly SortBy[] = ['name', 'created', 'updated', 'custom'];

/** A game or a folder, as something chosen, moved, copied or deleted. */
export type Item = { kind: 'game' | 'folder'; id: string };

export const EMPTY: Library = { folders: {}, places: {} };

type Games = Record<string, Game>;

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });

export const placeOf = (library: Library, gameId: string): string | null => library.places[gameId] ?? null;

/** The folders directly in one, by name: a folder has no dates, so only a sort by name can turn them round. */
export const foldersIn = (library: Library, parent: string | null, sort: Sort = DEFAULT_SORT): Folder[] => {
  const folders = Object.values(library.folders)
    .filter((folder) => folder.parent === parent)
    .sort(byName);
  return sort.by === 'name' && sort.descending ? folders.reverse() : folders;
};

/**
 * The games directly in a folder, the latest played first unless told otherwise. In the order
 * made by hand, a game the order does not know (a new one) comes before those it does.
 */
export const gamesIn = (library: Library, games: Games, parent: string | null, sort: Sort = DEFAULT_SORT): Game[] => {
  const here = Object.values(games).filter((game) => placeOf(library, game.id) === parent);
  const latest = (a: Game, b: Game) => b.updatedAt - a.updatedAt;
  if (sort.by === 'custom') {
    const at = new Map((library.order?.[parent ?? TOP] ?? []).map((id, index) => [id, index]));
    return here.sort((a, b) => (at.get(a.id) ?? -1) - (at.get(b.id) ?? -1) || latest(a, b));
  }
  const rising: Record<Exclude<SortBy, 'custom'>, (a: Game, b: Game) => number> = {
    name: byName,
    created: (a, b) => a.createdAt - b.createdAt,
    updated: (a, b) => a.updatedAt - b.updatedAt,
  };
  const order = rising[sort.by];
  return here.sort((a, b) => (sort.descending ? order(b, a) : order(a, b)) || latest(a, b));
};

/**
 * Games set down in a folder at a place of the user's choosing: before `before`, or last. The
 * folder's order by hand becomes what was on the screen (its games as `sort` lists them) with
 * these moved, so a drag in a sorted list starts from that list and not from an older order.
 */
export const reorderGames = (
  library: Library,
  games: Games,
  ids: readonly string[],
  to: string | null,
  before: string | null,
  sort: Sort = DEFAULT_SORT,
): Library => {
  if (to !== null && !library.folders[to]) return library;
  const moving = ids.filter((id) => games[id]);
  if (moving.length === 0) return library;
  const rest = gamesIn(library, games, to, sort)
    .map((game) => game.id)
    .filter((id) => !moving.includes(id));
  const at = before === null ? -1 : rest.indexOf(before);
  const order = at < 0 ? [...rest, ...moving] : [...rest.slice(0, at), ...moving, ...rest.slice(at)];
  const moved = moveItems(
    library,
    moving.map((id) => ({ kind: 'game', id })),
    to,
  );
  return { ...moved, order: { ...moved.order, [to ?? TOP]: order } };
};

/** Whether `sort` lists any folder's games in another order than the one made by hand. */
export const orderDiffers = (library: Library, games: Games, sort: Sort): boolean =>
  [null, ...Object.keys(library.folders)].some((parent) => {
    const kept = gamesIn(library, games, parent, { by: 'custom', descending: false });
    return gamesIn(library, games, parent, sort).some((game, index) => game.id !== kept[index]?.id);
  });

/** Every folder's order by hand made what `sort` shows of it: the list as it stands, kept. */
export const lockOrder = (library: Library, games: Games, sort: Sort): Library => ({
  ...library,
  order: Object.fromEntries(
    [null, ...Object.keys(library.folders)].map((parent) => [
      parent ?? TOP,
      gamesIn(library, games, parent, sort).map((game) => game.id),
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

/** How many games a folder holds, however deep. */
export const countGames = (library: Library, games: Games, id: string): number => {
  const inside = within(library, id);
  return Object.keys(games).filter((gameId) => inside.has(library.places[gameId] ?? '')).length;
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

const put = (places: Record<string, string>, gameId: string, to: string | null): Record<string, string> => {
  const next = { ...places };
  if (to === null) delete next[gameId];
  else next[gameId] = to;
  return next;
};

/** Moves games and folders into a folder (null is the top). A folder does not go inside itself. */
export const moveItems = (library: Library, items: readonly Item[], to: string | null): Library => {
  if (to !== null && !library.folders[to]) return library;
  let next = library;
  for (const item of items) {
    if (item.kind === 'game') next = { ...next, places: put(next.places, item.id, to) };
    else {
      const folder = next.folders[item.id];
      if (!folder || folder.parent === to || (to !== null && within(next, item.id).has(to))) continue;
      next = { ...next, folders: { ...next.folders, [item.id]: { ...folder, parent: to } } };
    }
  }
  return next;
};

/** Takes folders and games away. `games` is every game that went: those named, and all in the folders. */
export const removeItems = (
  library: Library,
  gameIds: readonly string[],
  items: readonly Item[],
): { library: Library; games: string[] } => {
  const gone = new Set<string>();
  for (const item of items)
    if (item.kind === 'folder' && library.folders[item.id]) for (const id of within(library, item.id)) gone.add(id);
  const games = new Set(items.filter((item) => item.kind === 'game').map((item) => item.id));
  for (const id of gameIds) if (gone.has(library.places[id] ?? '')) games.add(id);
  const folders = Object.fromEntries(Object.entries(library.folders).filter(([id]) => !gone.has(id)));
  const places = Object.fromEntries(Object.entries(library.places).filter(([id]) => !games.has(id)));
  return { library: { ...library, folders, places }, games: [...games].filter((id) => gameIds.includes(id)) };
};

/**
 * Copies games and folders into a folder, everything beneath a folder with it. `games` are the
 * copies to add. A copy set down beside what it was made from says so in its name.
 */
export const copyItems = (
  library: Library,
  games: Games,
  items: readonly Item[],
  to: string | null,
  makeId: () => string,
  now = Date.now(),
): { library: Library; games: Game[] } => {
  let next = library;
  const made: Game[] = [];
  const copyGame = (game: Game, into: string | null, name = game.name) => {
    const copy: Game = { ...game, id: makeId(), name, createdAt: now, updatedAt: now };
    made.push(copy);
    next = { ...next, places: put(next.places, copy.id, into) };
  };
  const copyFolder = (folder: Folder, into: string | null, name = folder.name) => {
    const id = makeId();
    // What is in it is read from the library as it was, so a folder copied into itself ends.
    const inside = { folders: foldersIn(library, folder.id), games: gamesIn(library, games, folder.id) };
    next = addFolder(next, id, name, into);
    for (const game of inside.games) copyGame(game, id);
    for (const child of inside.folders) copyFolder(child, id);
  };
  for (const item of items) {
    if (item.kind === 'game') {
      const game = games[item.id];
      if (game) copyGame(game, to, placeOf(library, game.id) === to ? `${game.name} (copy)` : game.name);
    } else {
      const folder = library.folders[item.id];
      if (folder) copyFolder(folder, to, folder.parent === to ? `${folder.name} (copy)` : folder.name);
    }
  }
  return { library: next, games: made };
};

/**
 * Every folder and game, anywhere, that a search finds: by name, and a game by its script
 * (`scriptOf` says what each game's is called) and its players too.
 */
export const search = (
  library: Library,
  games: Games,
  query: string,
  scriptOf: (game: Game) => string = () => '',
): { folders: Folder[]; games: Game[] } => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const has = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  if (words.length === 0) return { folders: [], games: [] };
  return {
    folders: Object.values(library.folders)
      .filter((folder) => has(folder.name))
      .sort(byName),
    games: Object.values(games)
      .filter((game) => has([game.name, scriptOf(game), ...game.seats.map((seat) => seat.name)].join('\n')))
      .sort((a, b) => b.updatedAt - a.updatedAt),
  };
};

/* ---- files ------------------------------------------------------------ */

/** A folder as a file: its games and its folders, all the way down. A game alone is a file of just the game. */
export type Bundle = { format: 'grimoire.folder'; version: 1; name: string; folders: Bundle[]; games: Game[] };

const bundle = (name: string, folders: Bundle[], games: Game[]): Bundle => ({
  format: 'grimoire.folder',
  version: 1,
  name,
  folders,
  games,
});

/** A folder (null is everything) as a file. */
export const bundleOf = (library: Library, games: Games, id: string | null, name: string): Bundle =>
  bundle(
    name,
    foldersIn(library, id).map((folder) => bundleOf(library, games, folder.id, folder.name)),
    gamesIn(library, games, id),
  );

/** Several chosen things as one file. */
export const bundleOfItems = (library: Library, games: Games, items: readonly Item[], name: string): Bundle =>
  bundle(
    name,
    items.flatMap((item) => {
      const folder = item.kind === 'folder' ? library.folders[item.id] : undefined;
      return folder ? [bundleOf(library, games, folder.id, folder.name)] : [];
    }),
    items.flatMap((item) => (item.kind === 'game' && games[item.id] ? [games[item.id]!] : [])),
  );

/** Every game in a folder file, however deep. */
export const gamesOfBundle = (file: Bundle): Game[] => [...file.games, ...file.folders.flatMap(gamesOfBundle)];

/** What a file holds, read but not yet put anywhere. */
export type Incoming = { games: Game[]; folders: ({ name: string } & Incoming)[] };

const MAX_DEPTH = 32;

/**
 * Reads whatever was exported from here: a game, a folder, or a list of either, to any depth.
 * `revive` is what makes a game of a stranger's JSON. Null when nothing in it is a game or a folder.
 */
export const readImport = (raw: unknown, revive: (raw: unknown) => Game | null, depth = 0): Incoming | null => {
  if (!raw || typeof raw !== 'object' || depth > MAX_DEPTH) return null;
  if (Array.isArray(raw)) {
    const parts = raw.map((part) => readImport(part, revive, depth + 1)).filter((part) => part !== null);
    if (parts.length === 0) return null;
    return { games: parts.flatMap((part) => part.games), folders: parts.flatMap((part) => part.folders) };
  }
  const record = raw as { format?: unknown; name?: unknown; folders?: unknown; games?: unknown };
  if (record.format === 'grimoire.folder') {
    const inside = readImport(
      [...(Array.isArray(record.folders) ? record.folders : []), ...(Array.isArray(record.games) ? record.games : [])],
      revive,
      depth + 1,
    ) ?? { games: [], folders: [] };
    return { games: [], folders: [{ name: typeof record.name === 'string' ? record.name : 'Imported', ...inside }] };
  }
  const game = revive(raw);
  return game ? { games: [game], folders: [] } : null;
};

/** How many games a read file holds. */
export const countIncoming = (incoming: Incoming): number =>
  incoming.games.length + incoming.folders.reduce((sum, folder) => sum + countIncoming(folder), 0);

/**
 * Sets a read file down in a folder. A game whose id is already here, or came twice in the file,
 * is given a new one, so nothing is ever overwritten.
 */
export const placeImport = (
  library: Library,
  taken: Iterable<string>,
  incoming: Incoming,
  to: string | null,
  makeId: () => string,
): { library: Library; games: Game[] } => {
  const ids = new Set(taken);
  const made: Game[] = [];
  let next = library;
  const place = (part: Incoming, into: string | null) => {
    for (const game of part.games) {
      const mine = ids.has(game.id) ? { ...game, id: makeId() } : game;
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
  return { library: next, games: made };
};

/** A library read back from storage: folders with a name and a parent that is there, places that are real. */
export const reviveLibrary = (raw: unknown, gameIds: Iterable<string>): Library => {
  const record = (raw && typeof raw === 'object' ? raw : {}) as { folders?: unknown; places?: unknown };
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
  const games = new Set(gameIds);
  const places: Record<string, string> = {};
  for (const [gameId, place] of Object.entries(
    (record.places && typeof record.places === 'object' ? record.places : {}) as object,
  ))
    if (games.has(gameId) && typeof place === 'string' && folders[place]) places[gameId] = place;
  // An order is kept for a folder that is there, and of it only the games that are.
  const order: Record<string, string[]> = {};
  for (const [key, ids] of Object.entries(
    ((record as { order?: unknown }).order && typeof (record as { order?: unknown }).order === 'object'
      ? (record as { order?: unknown }).order
      : {}) as object,
  ))
    if ((key === TOP || folders[key]) && Array.isArray(ids))
      order[key] = [...new Set(ids.filter((id): id is string => typeof id === 'string' && games.has(id)))];
  return Object.keys(order).length ? { folders, places, order } : { folders, places };
};
