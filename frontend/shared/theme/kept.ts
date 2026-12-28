// The themes a browser keeps: the ones the user has made, by name, and which of them is on. Pure;
// each site's settings hold a `Kept` and change it through these.

import { PRESETS_VERSION, withPresets } from './presets';
import { customFrom, reviveTheme, reviveThemes, type CustomTheme, type NamedTheme } from './theme';

export type Kept = {
  /** The one being worn and worked on: every change to it is kept in its entry among `themes`. */
  custom: CustomTheme;
  themes: NamedTheme[];
  themeId: string;
  /** Which presets the list has been given: one thrown away is not handed back. */
  presets: number;
};

const FIRST = 'first';

export const freshKept = (): Kept => ({
  custom: customFrom('light'),
  themes: withPresets([{ id: FIRST, name: 'My theme', theme: customFrom('light') }]),
  themeId: FIRST,
  presets: PRESETS_VERSION,
});

/**
 * The themes as they were saved, made whole: settings from before themes had names hold only the
 * one, which becomes the first of those kept; and the one that is on is always among them.
 */
export const reviveKept = (saved: { [K in keyof Kept]?: unknown }, current: Pick<Kept, 'custom'>): Kept => {
  let themes = reviveThemes(saved.themes);
  if (themes.length === 0)
    themes.push({ id: FIRST, name: 'My theme', theme: reviveTheme(saved.custom) ?? current.custom });
  if ((typeof saved.presets === 'number' ? saved.presets : 0) < PRESETS_VERSION) themes = withPresets(themes);
  const on = themes.find((entry) => entry.id === saved.themeId) ?? themes[0]!;
  return { themes, themeId: on.id, custom: on.theme, presets: PRESETS_VERSION };
};

type Patch = Partial<Kept>;

/** A theme added to those kept, and put on. */
export const added = (kept: Kept, id: string, name: string, theme: CustomTheme): Patch => ({
  themes: [...kept.themes, { id, name, theme }],
  themeId: id,
  custom: theme,
});

export const picked = (kept: Kept, id: string): Patch => {
  const found = kept.themes.find((entry) => entry.id === id);
  return found ? { themeId: id, custom: found.theme } : {};
};

export const renamed = (kept: Kept, name: string): Patch => ({
  themes: kept.themes.map((entry) => (entry.id === kept.themeId ? { ...entry, name } : entry)),
});

/** The one that is on is thrown away and its neighbour put on; the last one cannot be. */
export const deleted = (kept: Kept): Patch => {
  const at = kept.themes.findIndex((entry) => entry.id === kept.themeId);
  const next = kept.themes[at + 1] ?? kept.themes[at - 1];
  if (at < 0 || !next) return {};
  return { themes: kept.themes.filter((entry) => entry.id !== kept.themeId), themeId: next.id, custom: next.theme };
};

/** A change to the theme that is on is a change to its entry among those kept. */
export const changed = (kept: Kept, custom: CustomTheme): Patch => ({
  custom,
  themes: kept.themes.map((entry) => (entry.id === kept.themeId ? { ...entry, theme: custom } : entry)),
});

/** A theme renamed, whichever it is: the library renames what is chosen, not what is worn. */
export const renamedAt = (kept: Kept, id: string, name: string): Patch => ({
  themes: kept.themes.map((entry) => (entry.id === id ? { ...entry, name } : entry)),
});

/** Themes added to those kept, with nothing put on: what a file brought in. */
export const addedAll = (kept: Kept, entries: readonly NamedTheme[]): Patch => ({
  themes: [...kept.themes, ...entries],
});

/** Themes thrown away. There is always one left, and if the one worn went, the first left is put on. */
export const removed = (kept: Kept, ids: readonly string[]): Patch => {
  const left = kept.themes.filter((entry) => !ids.includes(entry.id)),
    themes = left.length > 0 ? left : kept.themes.slice(0, 1);
  if (themes.length === kept.themes.length) return {};
  const on = themes.find((entry) => entry.id === kept.themeId) ?? themes[0]!;
  return { themes, themeId: on.id, custom: on.theme };
};
