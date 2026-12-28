// What the user has set: the theme and the keys. Kept in localStorage, as the grimoire keeps its own;
// the themes are the same themes (`shared/theme`), so a theme saved from one site opens in the other.

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Binding, Overrides } from '@shared/hotkeys/bindings';
import { DEFAULT_SORT, SORTS, type Sort } from '@shared/library/library';
import { added, changed, deleted, freshKept, picked, renamed, reviveKept, type Kept } from '@shared/theme/kept';
import type { CustomTheme } from '@shared/theme/theme';
import type { Theme } from '@shared/theme/wear';

type Settings = Kept & {
  theme: Theme;
  /** Key bindings the user has changed; an action not named here keeps its default. */
  bindings: Overrides;
  /** How the scenarios are listed. */
  scenariosSort: Sort;
  /** Whether an exported scenario carries its rulepack, so it opens in a browser that has not got it. */
  carryPack: boolean;
  setSort: (sort: Sort) => void;
  setCarryPack: (on: boolean) => void;
  setTheme: (theme: Theme) => void;
  setCustom: (custom: CustomTheme) => void;
  addTheme: (name: string, theme: CustomTheme) => void;
  pickTheme: (id: string) => void;
  renameTheme: (name: string) => void;
  deleteTheme: () => void;
  /** A change to the themes kept, made in the library. */
  patchThemes: (patch: Partial<Kept>) => void;
  bind: (action: string, binding: Binding | null) => void;
  resetBinding: (action: string) => void;
  resetBindings: () => void;
};

/** Before there were settings the theme was one word of its own; with neither, the system's. */
const first = (): Theme => {
  try {
    const old = localStorage.getItem('feynmann.theme');
    if (old === 'dark' || old === 'light') return old;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const useSettings = create<Settings>()(
  persist(
    (set, get) => ({
      theme: first(),
      ...freshKept(),
      bindings: {},
      scenariosSort: DEFAULT_SORT,
      carryPack: false,
      setSort: (scenariosSort) => set({ scenariosSort }),
      setCarryPack: (carryPack) => set({ carryPack }),
      setTheme: (theme) => set({ theme }),
      setCustom: (custom) => set(changed(get(), custom)),
      addTheme: (name, theme) => set(added(get(), crypto.randomUUID(), name, theme)),
      pickTheme: (id) => set(picked(get(), id)),
      renameTheme: (name) => set(renamed(get(), name)),
      deleteTheme: () => set(deleted(get())),
      patchThemes: (patch) => set(patch),
      bind: (action, binding) => set({ bindings: { ...get().bindings, [action]: binding } }),
      resetBinding: (action) => {
        const bindings = { ...get().bindings };
        delete bindings[action];
        set({ bindings });
      },
      resetBindings: () => set({ bindings: {} }),
    }),
    {
      name: 'feynmann.settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<Settings>;
        const theme =
          saved.theme === 'light' || saved.theme === 'dark' || saved.theme === 'custom' ? saved.theme : current.theme;
        const bindings = saved.bindings && typeof saved.bindings === 'object' ? saved.bindings : {};
        const sort = saved.scenariosSort,
          scenariosSort =
            sort && SORTS.includes(sort.by)
              ? { by: sort.by, descending: sort.descending === true }
              : current.scenariosSort;
        return {
          ...current,
          theme,
          bindings,
          scenariosSort,
          carryPack: saved.carryPack === true,
          ...reviveKept(saved, current),
        };
      },
      partialize: ({ theme, custom, themes, themeId, presets, bindings, scenariosSort, carryPack }) => ({
        theme,
        custom,
        themes,
        themeId,
        presets,
        bindings,
        scenariosSort,
        carryPack,
      }),
    },
  ),
);
