import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { REMINDER_GAP } from '../game/layout';
import { PRESETS_VERSION, withPresets } from '../game/presets';
import { customFrom, reviveTheme, reviveThemes, type CustomTheme, type NamedTheme } from '../game/theme';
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
export type Theme = 'light' | 'dark' | 'custom';

// Folded away to begin with where there is no room beside the ring.
const roomy = typeof window === 'undefined' || window.innerWidth >= 1100;

type SettingsState = {
  /** Key bindings the user has changed; an action not named here keeps its default. */
  bindings: Overrides;
  /** Paper, the dark of night, or the user's own; and what their own is, kept while another is on. */
  theme: Theme;
  custom: CustomTheme;
  /**
   * The themes the user has made, by name, and which of them `custom` is: it is the one being
   * worn and worked on, and every change to it is kept in its entry here as it is made.
   */
  themes: NamedTheme[];
  themeId: string;
  /** Which presets the list has been given: one thrown away is not handed back. */
  presets: number;
  tokenScale: number;
  /** Reminders, beside their tokens; and how far apart the tokens stand round the ring. See `RingLook`. */
  reminderScale: number;
  tokenSpacing: number;
  /** The gap between the reminders of a stack, in reminders; below nought they overlap. */
  reminderGap: number;
  /** Whether tokens carry their place in the night order. */
  nightBadges: boolean;
  /** Whether the toolbar stays out of sight until the pointer goes to the top of the page. */
  hideBar: boolean;
  /** Whether a game exported, or copied as a gamestate, carries its rulepack with it. */
  carryPack: boolean;
  panels: Record<PanelId, PanelState>;
  /** Which tab the script panel is on. Of the two night tabs, the game's own `night` says which. */
  scriptTab: ScriptTab;

  setPanel: (id: PanelId, patch: Partial<PanelState>) => void;
  bind: (action: string, binding: Binding | null) => void;
  resetBinding: (action: string) => void;
  resetBindings: () => void;
  /** A theme added to those kept, and put on. */
  addTheme: (name: string, theme: CustomTheme) => void;
  pickTheme: (id: string) => void;
  renameTheme: (name: string) => void;
  /** The one that is on is thrown away and its neighbour put on; the last one cannot be. */
  deleteTheme: () => void;
  set: (
    patch: Partial<
      Pick<
        SettingsState,
        | 'theme'
        | 'custom'
        | 'tokenScale'
        | 'reminderScale'
        | 'tokenSpacing'
        | 'reminderGap'
        | 'nightBadges'
        | 'hideBar'
        | 'carryPack'
        | 'scriptTab'
      >
    >,
  ) => void;
};

const FIRST = 'first';

/**
 * The themes as they were saved, made whole: settings from before themes had names hold only the
 * one, which becomes the first of those kept; and the one that is on is always among them.
 */
const kept = (
  saved: Partial<SettingsState>,
  current: SettingsState,
): Pick<SettingsState, 'custom' | 'themes' | 'themeId' | 'presets'> => {
  let themes = reviveThemes(saved.themes);
  if (themes.length === 0)
    themes.push({ id: FIRST, name: 'My theme', theme: reviveTheme(saved.custom) ?? current.custom });
  if ((saved.presets ?? 0) < PRESETS_VERSION) themes = withPresets(themes);
  const on = themes.find((entry) => entry.id === saved.themeId) ?? themes[0]!;
  return { themes, themeId: on.id, custom: on.theme, presets: PRESETS_VERSION };
};

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      bindings: {},
      theme: 'light',
      custom: customFrom('light'),
      themes: withPresets([{ id: FIRST, name: 'My theme', theme: customFrom('light') }]),
      themeId: FIRST,
      presets: PRESETS_VERSION,
      tokenScale: 1,
      reminderScale: 1,
      tokenSpacing: 1,
      reminderGap: REMINDER_GAP,
      nightBadges: true,
      hideBar: false,
      carryPack: false,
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
      addTheme: (name, theme) => {
        const id = crypto.randomUUID();
        set({ themes: [...get().themes, { id, name, theme }], themeId: id, custom: theme });
      },
      pickTheme: (id) => {
        const found = get().themes.find((entry) => entry.id === id);
        if (found) set({ themeId: id, custom: found.theme });
      },
      renameTheme: (name) =>
        set({ themes: get().themes.map((entry) => (entry.id === get().themeId ? { ...entry, name } : entry)) }),
      deleteTheme: () => {
        const { themes, themeId } = get();
        const at = themes.findIndex((entry) => entry.id === themeId);
        const next = themes[at + 1] ?? themes[at - 1];
        if (at < 0 || !next) return;
        set({ themes: themes.filter((entry) => entry.id !== themeId), themeId: next.id, custom: next.theme });
      },
      // A change to the theme that is on is a change to its entry among those kept.
      set: (patch) =>
        set(
          patch.custom
            ? {
                ...patch,
                themes: get().themes.map((entry) =>
                  entry.id === get().themeId ? { ...entry, theme: patch.custom! } : entry,
                ),
              }
            : patch,
        ),
    }),
    {
      name: 'grimoire.settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // A panel added since the settings were saved is not in them: it keeps its default.
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          ...saved,
          ...kept(saved, current),
          panels: { ...current.panels, ...saved.panels },
        };
      },
      partialize: ({
        bindings,
        theme,
        custom,
        themes,
        themeId,
        presets,
        tokenScale,
        reminderScale,
        tokenSpacing,
        reminderGap,
        nightBadges,
        hideBar,
        carryPack,
        panels,
        scriptTab,
      }) => ({
        presets,
        bindings,
        theme,
        custom,
        themes,
        themeId,
        tokenScale,
        reminderScale,
        tokenSpacing,
        reminderGap,
        nightBadges,
        hideBar,
        carryPack,
        panels,
        scriptTab,
      }),
    },
  ),
);
