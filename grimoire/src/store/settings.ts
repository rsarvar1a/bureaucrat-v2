import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Binding, Overrides } from '../hotkeys/bindings';

export type NightScope = 'all' | 'inplay';

type SettingsState = {
  /** Key bindings the user has changed; an action not named here keeps its default. */
  bindings: Overrides;
  tokenScale: number;
  nightScope: NightScope;
  /** Whether tokens carry their place in the night order. */
  nightBadges: boolean;

  bind: (action: string, binding: Binding | null) => void;
  resetBinding: (action: string) => void;
  resetBindings: () => void;
  set: (patch: Partial<Pick<SettingsState, 'tokenScale' | 'nightScope' | 'nightBadges'>>) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      bindings: {},
      tokenScale: 1,
      nightScope: 'inplay',
      nightBadges: true,

      bind: (action, binding) => set({ bindings: { ...get().bindings, [action]: binding } }),
      resetBinding: (action) => {
        const bindings = { ...get().bindings };
        delete bindings[action];
        set({ bindings });
      },
      resetBindings: () => set({ bindings: {} }),
      set: (patch) => set(patch),
    }),
    {
      name: 'grimoire.settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ bindings, tokenScale, nightScope, nightBadges }) => ({
        bindings,
        tokenScale,
        nightScope,
        nightBadges,
      }),
    },
  ),
);
