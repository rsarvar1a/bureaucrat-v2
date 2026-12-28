// The library's own store: the scripts kept, where rulepacks and themes sit among their folders, the
// order of each tab (`shared/library/kept.ts`). Kept in localStorage.

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { KEPT_TABS, keptOf, libraryState, reviveLibraryState, type LibraryState } from '@shared/library/kept';
import { useLayout } from '../layout/store';

export const TABS = [{ id: 'scenarios', label: 'Scenarios' }, ...KEPT_TABS] as const;
export type Tab = (typeof TABS)[number]['id'];

export const useLibrary = create<LibraryState<'scenarios'>>()(
  persist((set, get) => libraryState(set, get, 'scenarios', () => crypto.randomUUID()), {
    name: 'feynmann.library',
    version: 1,
    storage: createJSONStorage(() => localStorage),
    merge: reviveLibraryState,
    partialize: keptOf,
  }),
);

/** Opens the library on one of its tabs. */
export const openLibrary = (tab: Tab) => {
  useLibrary.getState().setTab(tab);
  useLayout.getState().setPane('scenario');
};
