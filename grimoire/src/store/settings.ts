import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { REMINDER_GAP } from '../game/layout';
import type { Binding, Overrides } from '../hotkeys/bindings';

export type Side = 'left' | 'right';
/** The panels there are: the bluffs at the left, the script at the right, the notes below the bluffs. */
export type PanelId = Side | 'notes';
/**
 * A side panel: shown or folded away, where it was dragged to (null: docked at its own edge), and
 * how wide it was dragged (unset: its own width). Folding one away keeps the other two.
 */
export type PanelState = { open: boolean; at: { x: number; y: number } | null; width?: number };
export type ScriptTab = 'characters' | 'night';
export type Theme = 'light' | 'dark';

// Folded away to begin with where there is no room beside the ring.
const roomy = typeof window === 'undefined' || window.innerWidth >= 1100;

type SettingsState = {
  /** Key bindings the user has changed; an action not named here keeps its default. */
  bindings: Overrides;
  /** Paper, or the dark of night. */
  theme: Theme;
  tokenScale: number;
  /** Reminders, beside their tokens; and how far apart the tokens stand round the ring. See `RingLook`. */
  reminderScale: number;
  tokenSpacing: number;
  /** The gap between the reminders of a stack, in reminders; below nought they overlap. */
  reminderGap: number;
  /** Whether tokens carry their place in the night order. */
  nightBadges: boolean;
  panels: Record<PanelId, PanelState>;
  /** Which tab the script panel is on. Of the two night tabs, the game's own `night` says which. */
  scriptTab: ScriptTab;

  setPanel: (id: PanelId, patch: Partial<PanelState>) => void;
  bind: (action: string, binding: Binding | null) => void;
  resetBinding: (action: string) => void;
  resetBindings: () => void;
  set: (
    patch: Partial<
      Pick<
        SettingsState,
        'theme' | 'tokenScale' | 'reminderScale' | 'tokenSpacing' | 'reminderGap' | 'nightBadges' | 'scriptTab'
      >
    >,
  ) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      bindings: {},
      theme: 'light',
      tokenScale: 1,
      reminderScale: 1,
      tokenSpacing: 1,
      reminderGap: REMINDER_GAP,
      nightBadges: true,
      panels: { left: { open: roomy, at: null }, right: { open: roomy, at: null }, notes: { open: roomy, at: null } },
      scriptTab: 'characters',

      setPanel: (id, patch) => set({ panels: { ...get().panels, [id]: { ...get().panels[id], ...patch } } }),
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
      // A panel added since the settings were saved is not in them: it keeps its default.
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<SettingsState>;
        return { ...current, ...saved, panels: { ...current.panels, ...saved.panels } };
      },
      partialize: ({
        bindings,
        theme,
        tokenScale,
        reminderScale,
        tokenSpacing,
        reminderGap,
        nightBadges,
        panels,
        scriptTab,
      }) => ({
        bindings,
        theme,
        tokenScale,
        reminderScale,
        tokenSpacing,
        reminderGap,
        nightBadges,
        panels,
        scriptTab,
      }),
    },
  ),
);
