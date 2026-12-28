// The scripts a browser keeps, as files: every site fills the pane the same way.

import type { ReactNode } from 'react';
import { Files, type Export, type FilesProps } from './Files';
import { bundleOf, bundleOfItems, type Sort } from './library';
import { saveFile, type Kind } from './save';
import { readScripts, scriptAuthor, scriptFile, scriptSize, scriptsFile, type KeptScript } from './scripts';
import { shelfActs, type Shelf } from './shelf';

const KIND: Kind = { description: 'Scripts', type: 'application/json', extension: '.json' };
const slug = (name: string) => name.replace(/[^\w.-]+/g, '_') || 'scripts';
const when = (time: number) =>
  new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const ScriptIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 3h8l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
    <path d="M9 10h7M9 14h7M9 18h4" />
  </svg>
);

export type ScriptsTabProps = {
  shelf: Shelf<KeptScript>;
  setShelf: (shelf: Shelf<KeptScript>) => void;
  /** The kept script the open game or scenario is on, if it is on one. */
  currentId: string | null;
  sort: Sort;
  setSort: (sort: Sort) => void;
  newId: () => string;
  /** Plays the open game or scenario on it (a copy of it). */
  use: (script: KeptScript) => void;
  /** What is being played, in a word: "game", "scenario". */
  played: string;
  frame: FilesProps<KeptScript>['frame'];
  extra?: ReactNode;
};

export const ScriptsTab = ({
  shelf,
  setShelf,
  currentId,
  sort,
  setSort,
  newId,
  use,
  played,
  frame,
  extra,
}: ScriptsTabProps) => {
  // Read afresh each time: one press may change the shelf twice.
  const seen = { now: shelf };
  const acts = shelfActs(
    () => seen.now,
    (next) => setShelf((seen.now = next)),
    newId,
  );
  const exportOut = (what: Export) => {
    if ('file' in what) {
      const script = shelf.files[what.file];
      if (script) void saveFile(slug(script.name) + '.json', KIND, async () => JSON.stringify(scriptFile(script)));
      return;
    }
    const bundle =
      'items' in what
        ? bundleOfItems(shelf.library, shelf.files, what.items, what.name)
        : bundleOf(shelf.library, shelf.files, what.folder, what.name);
    void saveFile(slug(what.name) + '.scripts.json', KIND, async () => JSON.stringify(scriptsFile(bundle)));
  };
  const importIn = async (files: File[], to: string | null) => {
    let came = 0,
      failed = 0;
    for (const file of files) {
      let incoming = null;
      try {
        incoming = readScripts(JSON.parse(await file.text()), newId, file.name.replace(/\.json$/i, ''));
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
        all: 'Scripts',
        one: 'script',
        updated: 'By last changed',
        open: 'Use for this ' + played,
      }}
      files={shelf.files}
      library={shelf.library}
      currentId={currentId ?? ''}
      sort={sort}
      setSort={setSort}
      detailOf={(script) =>
        [
          scriptAuthor(script.raw) ? 'by ' + scriptAuthor(script.raw) : null,
          scriptSize(script.raw) + ' characters',
          'kept ' + when(script.createdAt),
        ]
          .filter(Boolean)
          .join(' · ')
      }
      textOf={(script) => scriptAuthor(script.raw) ?? ''}
      icon={<ScriptIcon />}
      open={(id) => shelf.files[id] && use(shelf.files[id])}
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
      extra={extra}
      frame={frame}
    />
  );
};
