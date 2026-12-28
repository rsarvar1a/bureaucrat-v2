// The themes a browser keeps, as files. They live in each site's settings (`theme/kept.ts`), so the
// pane works on a view of them and hands every change back as a change to what is kept.

import { useMemo } from 'react';
import { added, type Kept as KeptThemes } from '../theme/kept';
import { customFrom, reviveTheme, themeFile, themeName, type CustomTheme, type NamedTheme } from '../theme/theme';
import { Files, type Export, type FilesProps } from './Files';
import {
  bundleFile,
  bundleOf,
  bundleOfItems,
  freeName,
  moveItems,
  readImport,
  type Kept,
  type Library,
  type Shape,
  type Sort,
} from './library';
import { saveFile, type Kind } from './save';
import { namesIn, shelfActs, type Shelf } from './shelf';

type ThemeFile = Kept & { theme: CustomTheme };
const THEMES: Shape = { format: 'grimoire.themes', holds: 'themes' };
const KIND: Kind = { description: 'Themes', type: 'application/json', extension: '.json' };
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'theme';

const ThemeIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.8-1.8 0-1.4-1-1.6-1-2.7 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" />
    <circle cx="8" cy="11" r="1" />
    <circle cx="11" cy="7.5" r="1" />
    <circle cx="15.5" cy="8.5" r="1" />
  </svg>
);

/** The themes read back out of the view, in the order they were kept, new ones after. */
const themesOf = (files: Record<string, ThemeFile>, before: readonly NamedTheme[]): NamedTheme[] => {
  const entry = (file: ThemeFile): NamedTheme => ({
    id: file.id,
    name: themeName(file.name) ?? 'Untitled',
    theme: file.theme,
  });
  const old = new Set(before.map((theme) => theme.id));
  return [
    ...before.flatMap((theme) => (files[theme.id] ? [entry(files[theme.id]!)] : [])),
    ...Object.values(files)
      .filter((file) => !old.has(file.id))
      .map(entry),
  ];
};

export type ThemesTabProps = {
  kept: KeptThemes;
  setKept: (patch: Partial<KeptThemes>) => void;
  /** Whether a kept theme is what the site is wearing (and not its plain light or dark). */
  worn: boolean;
  /** Wears the kept theme that is on, in place of plain light or dark. */
  wear: () => void;
  library: Library;
  setLibrary: (library: Library) => void;
  sort: Sort;
  setSort: (sort: Sort) => void;
  newId: () => string;
  /** Opens the editor on the theme that is on. */
  edit: () => void;
  frame: FilesProps<ThemeFile>['frame'];
};

export const ThemesTab = ({
  kept,
  setKept,
  worn,
  wear,
  library,
  setLibrary,
  sort,
  setSort,
  newId,
  edit,
  frame,
}: ThemesTabProps) => {
  const files = useMemo(
    () =>
      Object.fromEntries(
        kept.themes.map((entry): [string, ThemeFile] => [entry.id, { ...entry, createdAt: 0, updatedAt: 0 }]),
      ),
    [kept.themes],
  );
  const seen: { now: Shelf<ThemeFile>; kept: KeptThemes } = { now: { files, library }, kept };
  const put = (next: Shelf<ThemeFile>) => {
    const was = seen.kept;
    let themes = themesOf(next.files, was.themes);
    // There is always a theme: the last one cannot be thrown away.
    if (themes.length === 0) themes = was.themes.filter((theme) => theme.id === was.themeId).slice(0, 1);
    const on = themes.find((theme) => theme.id === was.themeId) ?? themes[0]!;
    const patch = { themes, themeId: on.id, custom: on.id === was.themeId ? was.custom : on.theme };
    seen.kept = { ...was, ...patch };
    seen.now = { files: next.files, library: next.library };
    setKept(patch);
    setLibrary(next.library);
  };
  const acts = shelfActs(() => seen.now, put, newId);
  const pick = (id: string) => {
    const found = seen.kept.themes.find((theme) => theme.id === id);
    if (!found) return;
    const patch = { themeId: id, custom: found.theme };
    seen.kept = { ...seen.kept, ...patch };
    setKept(patch);
    wear();
  };

  const exportOut = (what: Export) => {
    if ('file' in what) {
      const theme = files[what.file];
      if (theme)
        void saveFile(slug(theme.name) + '.theme.json', KIND, async () =>
          JSON.stringify(themeFile(theme.theme, theme.name), null, 2),
        );
      return;
    }
    const bundle =
      'items' in what
        ? bundleOfItems(library, files, what.items, what.name)
        : bundleOf(library, files, what.folder, what.name);
    void saveFile(slug(what.name) + '.themes.json', KIND, async () =>
      JSON.stringify(bundleFile(THEMES, bundle, (theme) => themeFile(theme.theme, theme.name))),
    );
  };
  const importIn = async (given: File[], to: string | null) => {
    let came = 0,
      failed = 0;
    for (const file of given) {
      let incoming = null;
      try {
        const called = themeName(file.name.replace(/(\.theme)?\.json$/i, ''));
        incoming = readImport(THEMES, JSON.parse(await file.text()), (one): ThemeFile | null => {
          const theme = reviveTheme(one);
          const name = themeName((one as { name?: unknown } | null)?.name) ?? called ?? 'Loaded theme';
          return theme ? { id: newId(), name, createdAt: 0, updatedAt: 0, theme } : null;
        });
      } catch {
        /* counted below */
      }
      if (incoming) came += acts.place(incoming, to);
      else failed++;
    }
    return { came, failed };
  };

  return (
    <Files
      words={{
        all: 'Themes',
        one: 'theme',
        updated: 'By last changed',
        open: 'Use',
      }}
      sorts={['name', 'custom']}
      files={files}
      library={library}
      currentId={worn ? kept.themeId : ''}
      sort={sort}
      setSort={setSort}
      detailOf={(theme) =>
        [
          'based on ' + theme.theme.base,
          Object.keys(theme.theme.colors).length + ' colours of its own',
          theme.theme.fonts.display || theme.theme.fonts.body ? 'its own fonts' : null,
          theme.theme.css ? 'its own CSS' : null,
        ]
          .filter(Boolean)
          .join(' · ')
      }
      icon={<ThemeIcon />}
      create={(folder) => {
        const id = newId(),
          name = freeName('New theme', namesIn(files, library, folder));
        const patch = added(seen.kept, id, name, customFrom(seen.kept.custom.base));
        seen.kept = { ...seen.kept, ...patch };
        setKept(patch);
        setLibrary(moveItems(seen.now.library, [{ kind: 'file', id }], folder));
        wear();
        edit();
        return id;
      }}
      open={pick}
      acts={[
        {
          label: 'Edit',
          title: 'Use it and change its colours, fonts and the rest',
          run: (id) => {
            pick(id);
            edit();
          },
        },
      ]}
      rename={acts.rename}
      addFolder={acts.addFolder}
      renameFolder={acts.renameFolder}
      move={acts.move}
      reorder={acts.reorder}
      lockOrder={acts.lockOrder}
      copy={acts.copy}
      remove={acts.remove}
      exportOut={exportOut}
      importIn={importIn}
      frame={frame}
    />
  );
};
