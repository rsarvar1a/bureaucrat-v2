import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newId } from '../game/ids';
import { newGame, reviveGame } from '../game/reduce';
import type { Game } from '../game/types';

const HISTORY = 100;

type History = { past: Game[]; future: Game[] };

type GamesState = {
  games: Record<string, Game>;
  currentId: string;
  /** Undo and redo for each game, kept for the session only. */
  history: Record<string, History>;

  /** Runs one change against the current game. A change that returns the same game is not one. */
  apply: (change: (game: Game) => Game) => void;
  undo: () => void;
  redo: () => void;

  create: (name?: string) => void;
  select: (id: string) => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  /** Adds a game read from a file. One with an id already here comes in as a copy. */
  adopt: (raw: unknown) => boolean;
};

const nextName = (games: Record<string, Game>): string => {
  const taken = new Set(Object.values(games).map((game) => game.name));
  for (let n = Object.keys(games).length + 1; ; n++) if (!taken.has(`Game ${n}`)) return `Game ${n}`;
};

const first = newGame('Game 1');

/** The games and which one is on the table. There is always one: deleting the last makes another. */
export const useGames = create<GamesState>()(
  persist(
    (set, get) => ({
      games: { [first.id]: first },
      currentId: first.id,
      history: {},

      apply: (change) => {
        const { games, currentId, history } = get();
        const before = games[currentId];
        if (!before) return;
        const changed = change(before);
        if (changed === before) return;
        const past = [...(history[currentId]?.past ?? []), before].slice(-HISTORY);
        set({
          games: { ...games, [currentId]: { ...changed, updatedAt: Date.now() } },
          history: { ...history, [currentId]: { past, future: [] } },
        });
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

      create: (name) => {
        const game = newGame(name?.trim() || nextName(get().games));
        set({ games: { ...get().games, [game.id]: game }, currentId: game.id });
      },

      select: (id) => {
        if (get().games[id]) set({ currentId: id });
      },

      rename: (id, name) => {
        const game = get().games[id];
        if (game) set({ games: { ...get().games, [id]: { ...game, name } } });
      },

      duplicate: (id) => {
        const game = get().games[id];
        if (!game) return;
        const now = Date.now();
        const copy: Game = { ...game, id: newId(), name: `${game.name} (copy)`, createdAt: now, updatedAt: now };
        set({ games: { ...get().games, [copy.id]: copy }, currentId: copy.id });
      },

      remove: (id) => {
        const games = { ...get().games };
        delete games[id];
        const history = { ...get().history };
        delete history[id];
        if (Object.keys(games).length === 0) {
          const game = newGame('Game 1');
          games[game.id] = game;
        }
        const currentId = games[get().currentId]
          ? get().currentId
          : Object.values(games).sort((a, b) => b.updatedAt - a.updatedAt)[0]!.id;
        set({ games, history, currentId });
      },

      adopt: (raw) => {
        const game = reviveGame(raw);
        if (!game) return false;
        const games = get().games;
        const mine = games[game.id] ? { ...game, id: newId(), name: `${game.name} (imported)` } : game;
        set({ games: { ...games, [mine.id]: mine }, currentId: mine.id });
        return true;
      },
    }),
    {
      name: 'grimoire.games',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ games, currentId }) => ({ games, currentId }),
      // What is in storage is whatever an older build left there: read every game back through
      // `reviveGame`, drop what is not one, and make sure something is on the table.
      merge: (stored, current) => {
        const saved = (stored ?? {}) as { games?: Record<string, unknown>; currentId?: unknown };
        const games: Record<string, Game> = {};
        for (const raw of Object.values(saved.games ?? {})) {
          const game = reviveGame(raw);
          if (game) games[game.id] = game;
        }
        if (Object.keys(games).length === 0) return current;
        const currentId =
          typeof saved.currentId === 'string' && games[saved.currentId] ? saved.currentId : Object.keys(games)[0]!;
        return { ...current, games, currentId };
      },
    },
  ),
);

/** The game on the table. */
export const useGame = (): Game => useGames((state) => state.games[state.currentId]!);

/** Runs one change against the game on the table, from outside a component as well as in. */
export const apply = (change: (game: Game) => Game): void => useGames.getState().apply(change);

export const currentGame = (): Game => {
  const { games, currentId } = useGames.getState();
  return games[currentId]!;
};
