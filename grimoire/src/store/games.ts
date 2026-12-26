import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newId } from '../game/ids';
import { newGame, reviveGame } from '../game/reduce';
import {
  addFolder,
  copyItems,
  countIncoming,
  EMPTY,
  foldersIn,
  freeName,
  gamesIn,
  moveItems,
  placeImport,
  readImport,
  removeItems,
  reorderGames,
  lockOrder,
  type Sort,
  renameFolder,
  reviveLibrary,
  type Item,
  type Library,
} from '../game/library';
import type { Game } from '../game/types';
import { firstPack, packOf } from './packs';

const HISTORY = 100;

type History = { past: Game[]; future: Game[] };

type GamesState = {
  games: Record<string, Game>;
  currentId: string;
  /** Undo and redo for each game, kept for the session only. */
  history: Record<string, History>;

  /**
   * Runs one change against the current game. A change that returns the same game is not one.
   * `record: false` is for what is a way of looking rather than a move (which night is shown): it
   * is kept but not put in the undo history.
   */
  apply: (change: (game: Game) => Game, record?: boolean) => void;
  undo: () => void;
  redo: () => void;

  /** The folders the games are kept in. */
  library: Library;

  /** Makes a game in a folder and puts it on the table. */
  create: (folder?: string | null) => string;
  select: (id: string) => void;
  rename: (id: string, name: string) => void;
  addFolder: (parent: string | null) => string;
  renameFolder: (id: string, name: string) => void;
  move: (items: readonly Item[], to: string | null) => void;
  /** Sets games down in a folder before one of its games (null: last), as the list stands under `sort`. */
  reorder: (ids: readonly string[], to: string | null, before: string | null, sort: Sort) => void;
  /** Makes every folder's order by hand what `sort` shows of it. */
  lockOrder: (sort: Sort) => void;
  /** Copies into a folder; answers the games made. */
  copy: (items: readonly Item[], to: string | null) => Item[];
  /** Deletes games, and folders with all that is in them. There is always a game left: an empty table if need be. */
  removeItems: (items: readonly Item[]) => void;
  /** Sets down what a file held, in a folder. Answers how many games came in, or null if it held none and no folder. */
  importInto: (raw: unknown, to: string | null) => number | null;
};

const namesIn = (state: Pick<GamesState, 'games' | 'library'>, folder: string | null): string[] => [
  ...gamesIn(state.library, state.games, folder).map((game) => game.name),
  ...foldersIn(state.library, folder).map((other) => other.name),
];

// A new browser has no rulepack yet, so its first game is of none: the page asks for one.
const first = newGame('Game', firstPack());

/** The pack a new game is of: the one on the table's, so the next game is another of the same. */
const packNow = (state: Pick<GamesState, 'games' | 'currentId'>) => {
  const id = state.games[state.currentId]?.pack;
  if (!id) return firstPack();
  const pack = packOf(id);
  return { id, scripts: pack.id === id ? pack.scripts : [] };
};

/** The games and which one is on the table. There is always one: deleting the last makes another. */
export const useGames = create<GamesState>()(
  persist(
    (set, get) => ({
      games: { [first.id]: first },
      currentId: first.id,
      history: {},

      apply: (change, record = true) => {
        const { games, currentId, history } = get();
        const before = games[currentId];
        if (!before) return;
        const changed = change(before);
        if (changed === before) return;
        const next = { ...games, [currentId]: { ...changed, updatedAt: Date.now() } };
        if (!record) return set({ games: next });
        const past = [...(history[currentId]?.past ?? []), before].slice(-HISTORY);
        set({ games: next, history: { ...history, [currentId]: { past, future: [] } } });
      },

      undo: () => {
        const { games, currentId, history } = get();
        const now = games[currentId];
        const own = history[currentId];
        const before = own?.past.at(-1);
        if (!now || !own || !before) return;
        set({
          games: { ...games, [currentId]: before },
          history: { ...history, [currentId]: { past: own.past.slice(0, -1), future: [now, ...own.future] } },
        });
      },

      redo: () => {
        const { games, currentId, history } = get();
        const now = games[currentId];
        const own = history[currentId];
        const after = own?.future[0];
        if (!now || !own || !after) return;
        set({
          games: { ...games, [currentId]: after },
          history: { ...history, [currentId]: { past: [...own.past, now], future: own.future.slice(1) } },
        });
      },

      library: EMPTY,

      create: (folder = null) => {
        const game = newGame(freeName('Game', namesIn(get(), folder)), packNow(get()));
        set({
          games: { ...get().games, [game.id]: game },
          library: moveItems(get().library, [{ kind: 'game', id: game.id }], folder),
          currentId: game.id,
        });
        return game.id;
      },

      select: (id) => {
        if (get().games[id]) set({ currentId: id });
      },

      rename: (id, name) => {
        const game = get().games[id];
        if (game) set({ games: { ...get().games, [id]: { ...game, name } } });
      },

      addFolder: (parent) => {
        const id = newId();
        set({ library: addFolder(get().library, id, freeName('New folder', namesIn(get(), parent)), parent) });
        return id;
      },

      renameFolder: (id, name) => set({ library: renameFolder(get().library, id, name) }),

      move: (items, to) => set({ library: moveItems(get().library, items, to) }),

      reorder: (ids, to, before, sort) =>
        set({ library: reorderGames(get().library, get().games, ids, to, before, sort) }),

      lockOrder: (sort) => set({ library: lockOrder(get().library, get().games, sort) }),

      copy: (items, to) => {
        const { games, library } = get();
        const before = new Set(Object.keys(library.folders));
        const copied = copyItems(library, games, items, to, newId);
        const made = Object.fromEntries(copied.games.map((game) => [game.id, game]));
        set({ games: { ...games, ...made }, library: copied.library });
        return [
          ...foldersIn(copied.library, to)
            .filter((folder) => !before.has(folder.id))
            .map((folder): Item => ({ kind: 'folder', id: folder.id })),
          ...copied.games
            .filter((game) => (copied.library.places[game.id] ?? null) === to)
            .map((game): Item => ({ kind: 'game', id: game.id })),
        ];
      },

      removeItems: (items) => {
        const removed = removeItems(get().library, Object.keys(get().games), items);
        const games = { ...get().games };
        const history = { ...get().history };
        for (const id of removed.games) {
          delete games[id];
          delete history[id];
        }
        if (Object.keys(games).length === 0) {
          const game = newGame('Game', firstPack());
          games[game.id] = game;
        }
        const currentId = games[get().currentId]
          ? get().currentId
          : Object.values(games).sort((a, b) => b.updatedAt - a.updatedAt)[0]!.id;
        set({ games, history, library: removed.library, currentId });
      },

      importInto: (raw, to) => {
        const incoming = readImport(raw, reviveGame);
        if (!incoming) return null;
        const { games, library } = get();
        const placed = placeImport(library, Object.keys(games), incoming, to, newId);
        const made = Object.fromEntries(placed.games.map((game) => [game.id, game]));
        set({ games: { ...games, ...made }, library: placed.library });
        return countIncoming(incoming);
      },
    }),
    {
      name: 'grimoire.games',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ games, currentId, library }) => ({ games, currentId, library }),
      // What is in storage is whatever an older build left there: read every game back through
      // `reviveGame`, drop what is not one, and make sure something is on the table.
      merge: (stored, current) => {
        const saved = (stored ?? {}) as { games?: Record<string, unknown>; currentId?: unknown; library?: unknown };
        const games: Record<string, Game> = {};
        for (const raw of Object.values(saved.games ?? {})) {
          const game = reviveGame(raw);
          if (game) games[game.id] = game;
        }
        if (Object.keys(games).length === 0) return current;
        const currentId =
          typeof saved.currentId === 'string' && games[saved.currentId] ? saved.currentId : Object.keys(games)[0]!;
        return { ...current, games, currentId, library: reviveLibrary(saved.library, Object.keys(games)) };
      },
    },
  ),
);

/** The game on the table. */
export const useGame = (): Game => useGames((state) => state.games[state.currentId]!);

/** Runs one change against the game on the table, from outside a component as well as in. */
export const apply = (change: (game: Game) => Game, record = true): void => useGames.getState().apply(change, record);

export const currentGame = (): Game => {
  const { games, currentId } = useGames.getState();
  return games[currentId]!;
};
