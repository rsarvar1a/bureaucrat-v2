import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { infoOf, revivePack, type PackInfo } from '../pack/revive';
import { BLANK, NO_PACK } from '../pack/blank';
import type { Rulepack } from '../pack/types';
import { database } from './idb';

/**
 * The rulepacks in this browser. A pack is far too large for `localStorage` once it carries
 * pictures, so each is kept whole in IndexedDB under its id; what is kept here beside them is a
 * list of what there is (`installed`), small enough to read before anything else has loaded.
 * Packs of one id are printings of one game and are kept side by side (`packKey`); `using` says
 * which of them a game of that id is drawn with, and changing it changes no game.
 * None is part of the app: a new browser has no pack until one is added.
 *
 * A pack is in `loaded` once it has been read: only the one the game on the table is of ever
 * needs to be. Its pictures are then addresses the page can draw from (`blob:` ones, made here
 * from the `data:` ones a file carries).
 */
const run = database('grimoire.packs', 'packs');

const BASE = import.meta.env.BASE_URL;

/** A pack that comes with the site and is fetched only when someone asks for it. */
export type Bundled = PackInfo & { file: string };

let bundled: Promise<Bundled[]> | null = null;
/** The packs the site offers, from the list its build leaves beside them. None if there is no such list. */
export const bundledPacks = (): Promise<Bundled[]> =>
  (bundled ??= fetch(`${BASE}packs/index.json`)
    .then((response) => (response.ok ? (response.json() as Promise<unknown>) : []))
    .then((raw) =>
      Array.isArray(raw)
        ? raw.filter(
            (item): item is Bundled =>
              !!item &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.key === 'string' &&
              typeof item.file === 'string',
          )
        : [],
    )
    .catch(() => []));

/** Reads one of the site's own packs. */
export const fetchBundled = async (pack: Bundled): Promise<Rulepack | null> => {
  try {
    const response = await fetch(`${BASE}packs/${pack.file}`);
    if (!response.ok) return null;
    const revived = revivePack(await response.json());
    return revived.ok ? revived.pack : null;
  } catch {
    return null;
  }
};

const made = new Map<string, string[]>();

// A picture carried in the file becomes one the browser holds once and draws from by a short address.
const blobUrl = (address: string): string => {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(address);
  if (!match) return address;
  try {
    const bytes = Uint8Array.from(atob(match[2]!), (char) => char.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type: match[1]! }));
  } catch {
    return address;
  }
};

const forget = (id: string) => {
  for (const url of made.get(id) ?? []) URL.revokeObjectURL(url);
  made.delete(id);
};

const drawable = (pack: Rulepack): Rulepack => {
  forget(pack.id);
  const urls: string[] = [];
  const images = Object.fromEntries(
    Object.entries(pack.images).map(([key, address]) => {
      const url = blobUrl(address);
      if (url !== address) urls.push(url);
      return [key, url];
    }),
  );
  made.set(pack.id, urls);
  return { ...pack, images };
};

type PacksState = {
  /** What is kept in this browser: every printing of every pack. */
  installed: PackInfo[];
  /** Which printing is drawn for a pack of which there are several, by the pack's id. */
  using: Record<string, string>;
  /** The packs that have been read, by id: for each, the printing in use. */
  loaded: Record<string, Rulepack>;
  /** The packs asked for that this browser does not have. */
  missing: Record<string, true>;

  /** Reads a pack if it is not read already; afterwards it is in `loaded` or in `missing`. */
  ensure: (id: string) => Promise<void>;
  /**
   * Keeps a pack, beside any other printing of it and in place of one of the same variant, and
   * draws with it from now on; `beside`, a pack that already has a printing in use goes on being
   * drawn with that one. False if this browser would not keep it: it is then here until the page
   * is closed.
   */
  install: (pack: Rulepack, beside?: boolean) => Promise<boolean>;
  /** Draws a pack with another of its printings. A game of it is the same game, drawn differently. */
  use: (key: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** A pack as its file: with its pictures as it came. */
  file: (key: string) => Promise<Rulepack | null>;
};

const reading = new Map<string, Promise<void>>();

/**
 * What storage says of a printing: the pack, null where it holds none it can read, and `'shut'`
 * where it could not be asked at all (which says nothing of whether the pack is there).
 */
const ask = async (key: string): Promise<Rulepack | null | 'shut'> => {
  let raw: unknown;
  try {
    raw = await run('readonly', (store) => store.get(key) as IDBRequest<unknown>);
  } catch {
    return 'shut';
  }
  const revived = raw === undefined ? null : revivePack(raw);
  return revived?.ok ? revived.pack : null;
};

const stored = async (key: string): Promise<Rulepack | null> => {
  const pack = await ask(key);
  return pack === 'shut' ? null : pack;
};

type Get = () => PacksState;
type Set = (next: Partial<PacksState>) => void;

/**
 * A printing the list names, read. One that storage turns out not to hold is struck from the list,
 * so it is offered to be added again and is never a row that does nothing when pressed.
 */
const held = async (key: string, get: Get, set: Set): Promise<Rulepack | null> => {
  const pack = await ask(key);
  if (pack === 'shut') return null;
  if (!pack && get().installed.some((info) => info.key === key)) {
    const using = Object.fromEntries(Object.entries(get().using).filter(([, used]) => used !== key));
    set({ installed: get().installed.filter((info) => info.key !== key), using });
  }
  return pack;
};

/** The printing of a pack that is to be drawn, read; if storage has lost it, the next there is. */
const heldOf = async (id: string, get: Get, set: Set): Promise<Rulepack | null> => {
  let key = keyInUse(get(), id);
  while (key) {
    const pack = await held(key, get, set);
    if (pack) return pack;
    const next = keyInUse(get(), id);
    // Still the same one: storage could not be asked, and asking again would not help.
    if (next === key) return null;
    key = next;
  }
  return null;
};

/** The printing of a pack that is drawn: the one chosen, if it is still here, or else the first there is. */
export const keyInUse = (state: Pick<PacksState, 'installed' | 'using'>, id: string): string | null => {
  const printings = state.installed.filter((info) => info.id === id);
  return (printings.find((info) => info.key === state.using[id]) ?? printings[0])?.key ?? null;
};

export const usePacks = create<PacksState>()(
  persist(
    (set, get) => ({
      installed: [],
      using: {},
      loaded: {},
      missing: {},

      ensure: (id) => {
        if (id === NO_PACK || get().loaded[id] || get().missing[id]) return Promise.resolve();
        let pending = reading.get(id);
        if (!pending) {
          pending = heldOf(id, get, set)
            .then((pack) => {
              if (pack) set({ loaded: { ...get().loaded, [id]: drawable(pack) } });
              else set({ missing: { ...get().missing, [id]: true } });
            })
            .finally(() => reading.delete(id));
          reading.set(id, pending);
        }
        return pending;
      },

      install: async (pack, beside = false) => {
        const info = infoOf(pack);
        const installed = [...get().installed.filter((other) => other.key !== info.key), info];
        const other = keyInUse(get(), pack.id);
        if (beside && other && other !== info.key) set({ installed });
        else {
          const missing = { ...get().missing };
          delete missing[pack.id];
          set({
            loaded: { ...get().loaded, [pack.id]: drawable(pack) },
            installed,
            using: { ...get().using, [pack.id]: info.key },
            missing,
          });
        }
        try {
          await run('readwrite', (store) => store.put(pack, info.key));
          return true;
        } catch {
          return false;
        }
      },

      use: async (key) => {
        const info = get().installed.find((other) => other.key === key);
        if (!info) return;
        if (keyInUse(get(), info.id) === key && get().loaded[info.id]) return;
        const pack = await held(key, get, set);
        if (!pack) return;
        const missing = { ...get().missing };
        delete missing[info.id];
        set({
          loaded: { ...get().loaded, [info.id]: drawable(pack) },
          using: { ...get().using, [info.id]: key },
          missing,
        });
      },

      remove: async (key) => {
        const info = get().installed.find((other) => other.key === key);
        if (!info) return;
        const was = keyInUse(get(), info.id);
        const installed = get().installed.filter((other) => other.key !== key);
        const using = { ...get().using };
        if (using[info.id] === key) delete using[info.id];
        set({ installed, using });
        await run('readwrite', (store) => store.delete(key)).catch(() => undefined);
        if (was !== key) return;
        // The printing that was being drawn has gone: draw with another of the same pack if there
        // is one, and otherwise tell a game of it at once, not leave it waiting on a read.
        const pack = await heldOf(info.id, get, set);
        if (pack) {
          set({ loaded: { ...get().loaded, [info.id]: drawable(pack) } });
          return;
        }
        const loaded = { ...get().loaded };
        delete loaded[info.id];
        forget(info.id);
        set({ loaded, missing: { ...get().missing, [info.id]: true } });
      },

      file: stored,
    }),
    {
      name: 'grimoire.packs',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ installed, using }) => ({ installed, using }),
      // Before printings were kept side by side a pack was kept under its id alone.
      migrate: (persisted) => {
        const state = (persisted ?? {}) as { installed?: (Omit<PackInfo, 'key'> & { key?: string })[] };
        return {
          installed: (state.installed ?? []).map((info) => ({ ...info, key: info.key ?? info.id })),
          using: {},
        };
      },
    },
  ),
);

/** A pack that has been read, or the blank one while it has not. */
export const packOf = (id: string): Rulepack => usePacks.getState().loaded[id] ?? BLANK;

/** The pack a game made from nothing is of: the first one this browser has, or none yet. */
export const firstPack = (): { id: string; scripts: readonly { id: string }[] } =>
  usePacks.getState().installed[0] ?? BLANK;
