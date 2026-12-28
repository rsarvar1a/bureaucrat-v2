// What a site's library keeps beside its games or scenarios, as the state of one small store: the
// scripts, where each rulepack and theme sits among its folders (the packs themselves are in
// IndexedDB, the themes in the settings), how each tab is ordered, and which tab is open. Each site
// makes its own store of this (the shared workspace has no store of its own to make one with).

import { addFolder, EMPTY, foldersIn, moveItems, reviveLibrary, SORTS, type Library, type Sort } from './library';
import { editionRaw, fromOf, keptAs, keptScript, reviveKeptScript, type Edition, type KeptScript } from './scripts';
import { emptyShelf, reviveShelf, shelfActs, type Shelf } from './shelf';

/** The tabs every site has after its own first one. */
export const KEPT_TABS = [
  { id: 'scripts', label: 'Scripts' },
  { id: 'packs', label: 'Rulepacks' },
  { id: 'themes', label: 'Themes' },
] as const;
export type KeptTab = (typeof KEPT_TABS)[number]['id'];
const SORT: Record<KeptTab, Sort> = {
  scripts: { by: 'name', descending: false },
  packs: { by: 'name', descending: false },
  themes: { by: 'custom', descending: false },
};

/**
 * Where what a site hands a browser is filed: its preset themes, the rulepacks it carries, and a
 * copy of each script of a rulepack as the pack is added. Each is filed once (`given`), so one
 * moved out, renamed or thrown away is not handed back, and the folder is a folder like any other.
 */
export const DEFAULTS = { themes: 'Default themes', packs: 'Default rulepacks', scripts: 'Default scripts' } as const;

/** The folder of that name at the top, made if there is none. */
export const folderCalled = (library: Library, name: string, newId: () => string): { library: Library; id: string } => {
  const found = foldersIn(library, null).find((folder) => folder.name === name);
  if (found) return { library, id: found.id };
  const id = newId();
  return { library: addFolder(library, id, name, null), id };
};

/** The ids not yet given, filed in the default folder; nothing made if there are none. */
const filed = (library: Library, ids: readonly string[], name: string, newId: () => string): Library => {
  if (ids.length === 0) return library;
  const folder = folderCalled(library, name, newId);
  return moveItems(
    folder.library,
    ids.map((id) => ({ kind: 'file' as const, id })),
    folder.id,
  );
};

export type LibraryState<First extends string> = {
  tab: First | KeptTab;
  scripts: Shelf<KeptScript>;
  packs: Library;
  themes: Library;
  sorts: Record<KeptTab, Sort>;
  /** What has been filed in a default folder already: `theme:<id>`, `pack:<id>`, `script:<pack>/<script>`. */
  given: string[];
  setTab: (tab: First | KeptTab) => void;
  setScripts: (scripts: Shelf<KeptScript>) => void;
  setPacks: (packs: Library) => void;
  setThemes: (themes: Library) => void;
  setSort: (tab: KeptTab, sort: Sort) => void;
  /** Keeps a script, unless the same one is kept already; answers the kept one. */
  keepScript: (raw: unknown[], name?: string | null) => KeptScript;
  /** Files the site's own themes and rulepacks, by id, in their default folders: each once. */
  giveThemes: (ids: readonly string[]) => void;
  /**
   * Files the site's rulepacks that are here in the default folder, each once for as long as it stays.
   * `gone` are the site's that are not here: one of those added again later is filed again.
   */
  givePacks: (ids: readonly string[], gone?: readonly string[]) => void;
  /** Keeps a copy of each of a rulepack's scripts in the default folder: each once. */
  giveScripts: (packId: string, editions: readonly Edition[]) => void;
};

/** Whether a rulepack has a script the library has not been given a copy of. */
export const owesScripts = (given: readonly string[], packId: string, editionIds: readonly string[]): boolean =>
  editionIds.some((id) => !given.includes('script:' + fromOf(packId, id)));

export const libraryState = <First extends string>(
  set: (patch: Partial<LibraryState<First>>) => void,
  get: () => LibraryState<First>,
  first: First,
  newId: () => string,
): LibraryState<First> => ({
  tab: first,
  scripts: emptyShelf(),
  packs: EMPTY,
  themes: EMPTY,
  sorts: SORT,
  given: [],
  setTab: (tab) => set({ tab }),
  setScripts: (scripts) => set({ scripts }),
  setPacks: (packs) => set({ packs }),
  setThemes: (themes) => set({ themes }),
  setSort: (tab, sort) => set({ sorts: { ...get().sorts, [tab]: sort } }),
  keepScript: (raw, name) =>
    keptAs(get().scripts.files, raw) ??
    shelfActs(
      () => get().scripts,
      (scripts) => set({ scripts }),
      newId,
    ).put(keptScript(newId(), raw, name)),
  giveThemes: (ids) => {
    const { given, themes } = get(),
      fresh = ids.filter((id) => !given.includes('theme:' + id));
    if (fresh.length === 0) return;
    set({
      themes: filed(themes, fresh, DEFAULTS.themes, newId),
      given: [...given, ...fresh.map((id) => 'theme:' + id)],
    });
  },
  givePacks: (ids, gone = []) => {
    const { packs } = get(),
      given = get().given.filter((mark) => !gone.some((id) => mark === 'pack:' + id)),
      fresh = ids.filter((id) => !given.includes('pack:' + id));
    if (fresh.length === 0 && given.length === get().given.length) return;
    set({ packs: filed(packs, fresh, DEFAULTS.packs, newId), given: [...given, ...fresh.map((id) => 'pack:' + id)] });
  },
  giveScripts: (packId, editions) => {
    const { given, scripts } = get(),
      fresh = editions.filter((edition) => !given.includes('script:' + fromOf(packId, edition.id)));
    if (fresh.length === 0) return;
    const copies = fresh.map(
        (edition): KeptScript => ({
          ...keptScript(newId(), editionRaw(edition), edition.name),
          from: fromOf(packId, edition.id),
        }),
      ),
      files = { ...scripts.files, ...Object.fromEntries(copies.map((copy) => [copy.id, copy])) };
    set({
      scripts: {
        files,
        library: filed(
          scripts.library,
          copies.map((copy) => copy.id),
          DEFAULTS.scripts,
          newId,
        ),
      },
      given: [...given, ...fresh.map((edition) => 'script:' + fromOf(packId, edition.id))],
    });
  },
});

/** A library of files kept elsewhere, read back: a place for a file that has since gone is never looked at. */
const places = (raw: unknown): Library =>
  reviveLibrary(raw, Object.keys(((raw as { places?: unknown } | null)?.places ?? {}) as object));

/** What was saved, made whole. The tab is not kept: the pane opens where it is asked to. */
export const reviveLibraryState = <First extends string>(
  stored: unknown,
  current: LibraryState<First>,
): LibraryState<First> => {
  const saved = (stored ?? {}) as {
      scripts?: unknown;
      packs?: unknown;
      themes?: unknown;
      sorts?: Partial<Record<KeptTab, Sort>>;
      given?: unknown;
    },
    sorts = { ...SORT };
  for (const tab of Object.keys(SORT) as KeptTab[]) {
    const sort = saved.sorts?.[tab];
    if (sort && SORTS.includes(sort.by)) sorts[tab] = { by: sort.by, descending: sort.descending === true };
  }
  return {
    ...current,
    scripts: reviveShelf(saved.scripts, reviveKeptScript),
    packs: places(saved.packs),
    themes: places(saved.themes),
    sorts,
    given: Array.isArray(saved.given) ? saved.given.filter((one): one is string => typeof one === 'string') : [],
  };
};
export const keptOf = <First extends string>({ scripts, packs, themes, sorts, given }: LibraryState<First>) => ({
  scripts,
  packs,
  themes,
  sorts,
  given,
});
