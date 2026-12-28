import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { KEPT_TABS, keptOf, libraryState, reviveLibraryState, type LibraryState } from '@shared/library/kept';
import type { Loaded } from '../game/load';
import { scriptBackground, setBackground, setScript } from '../game/reduce';
import type { Rulepack } from '../pack/types';
import { apply } from './games';
import { useUi } from './ui';

/** The library's tabs: the games first, then what both sites keep (`shared/library/kept.ts`). */
export const TABS = [{ id: 'games', label: 'Games' }, ...KEPT_TABS] as const;
export type Tab = (typeof TABS)[number]['id'];

/**
 * What the library keeps beside the games: the scripts, where each rulepack and theme sits among
 * its folders, and the order of each tab. The packs themselves are in IndexedDB (`packs.ts`) and
 * the themes in the settings.
 */
export const useLibrary = create<LibraryState<'games'>>()(
  persist((set, get) => libraryState(set, get, 'games', () => crypto.randomUUID()), {
    name: 'grimoire.library',
    version: 1,
    storage: createJSONStorage(() => localStorage),
    merge: reviveLibraryState,
    partialize: keptOf,
  }),
);

/** Opens the library on one of its tabs. */
export const openLibrary = (tab: Tab) => {
  useLibrary.getState().setTab(tab);
  useUi.getState().open({ kind: 'games' });
};

/**
 * Plays the game on the table on a script that has been read, and keeps the script in the library
 * for the next game. A script that names a background for itself brings it along. Answers why
 * not, if it could not be read.
 */
export const layScript = (loaded: Loaded, from: string, pack: Rulepack): string | null => {
  if (!loaded.ok) return loaded.reason;
  useLibrary
    .getState()
    .keepScript(loaded.raw, loaded.script.name ?? (/\.json$/i.test(from) ? from.replace(/\.json$/i, '') : null));
  const own = scriptBackground(loaded.raw);
  apply((g) => {
    const next = setScript(g, { kind: 'custom', raw: loaded.raw, source: from }, pack);
    return own ? setBackground(next, own) : next;
  });
  return null;
};
