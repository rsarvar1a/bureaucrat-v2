// The rulepacks a browser keeps, as files. A pack is megabytes and lives in IndexedDB under an id
// that is its own, so the pane keeps only where each sits among folders; adding, reading back and
// throwing away are the site's, which knows its own format.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Files, type Export, type FilesProps } from './Files';
import {
  bundleOf,
  bundleOfItems,
  countIncoming,
  placeImport,
  readImport,
  type Bundle,
  type Incoming,
  type Kept,
  type Library,
  type Shape,
  type Sort,
} from './library';
import { saveFile, type Kind } from './save';
import { folderActs } from './shelf';
import { removeItems } from './library';

export type PackRow = Kept & { detail: string };
/** A pack the site carries that is not the one kept here: to add, to update to, or to put in its place. */
export type Offer = { key: string; name: string; detail: string; says: string; act: string; primary: boolean };

const KIND: Kind = { description: 'Rulepacks', type: 'application/json', extension: '.json' };
const slug = (name: string) => name.replace(/[^\w.-]+/g, '_') || 'rulepacks';

const PackIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z" />
    <path d="M4 7.5 12 12l8-4.5M12 12v9" />
  </svg>
);

export type PacksTabProps = {
  packs: readonly PackRow[];
  /** The one the open game or scenario is drawn with. */
  currentId: string | null;
  library: Library;
  setLibrary: (library: Library) => void;
  sort: Sort;
  setSort: (sort: Sort) => void;
  newId: () => string;
  /** Plays the open game or scenario with it; what the button for that says. */
  use: (id: string) => void;
  useLabel: string;
  remove: (ids: string[]) => void;
  /** A kept pack as the JSON of its file, or null if it could not be read back. */
  fileOf: (id: string) => Promise<unknown>;
  /** Whether a stranger's JSON is a rulepack of this site's. */
  isPack: (raw: unknown) => boolean;
  /** Keeps a pack read from a file; answers the id it is kept under, or null if it was refused. */
  keep: (raw: unknown) => Promise<string | null>;
  /** How this site writes a folder of them. */
  shape: Shape;
  offered: readonly Offer[];
  add: (key: string) => Promise<string | null>;
  frame: FilesProps<PackRow>['frame'];
};

export const PacksTab = (props: PacksTabProps) => {
  const { packs, library, setLibrary, shape } = props;
  const files = useMemo(() => Object.fromEntries(packs.map((pack) => [pack.id, pack])), [packs]);
  const seen = useRef({ files, library });
  seen.current = { files, library };
  const put = (next: Library) => {
    seen.current = { ...seen.current, library: next };
    setLibrary(next);
  };
  const acts = folderActs(() => seen.current, put, props.newId);
  const [busy, setBusy] = useState<string | null>(null),
    [said, setSaid] = useState<string | null>(null);
  useEffect(() => setSaid(null), [packs]);

  const write = async (bundle: Bundle<PackRow>): Promise<Record<string, unknown>> => ({
    format: shape.format,
    version: 1,
    name: bundle.name,
    folders: await Promise.all(bundle.folders.map(write)),
    [shape.holds]: (await Promise.all(bundle.files.map((pack) => props.fileOf(pack.id)))).filter(
      (pack) => pack !== null && pack !== undefined,
    ),
  });
  const exportOut = (what: Export) => {
    if ('file' in what) {
      const pack = files[what.file];
      if (pack)
        void saveFile(slug(pack.id) + '.rulepack.json', KIND, async () => JSON.stringify(await props.fileOf(pack.id)));
      return;
    }
    const bundle =
      'items' in what
        ? bundleOfItems(library, files, what.items, what.name)
        : bundleOf(library, files, what.folder, what.name);
    void saveFile(slug(what.name) + '.rulepacks.json', KIND, async () => JSON.stringify(await write(bundle)));
  };
  const importIn = async (given: File[], to: string | null) => {
    let came = 0,
      failed = 0;
    // Each pack in what was read is kept, and stands where the file had it.
    const keepAll = async (part: Incoming<unknown>): Promise<Incoming<Kept>> => {
      const rows: Kept[] = [];
      for (const raw of part.files) {
        const id = await props.keep(raw);
        if (id) rows.push({ id, name: id, createdAt: 0, updatedAt: 0 });
      }
      const folders = [];
      for (const folder of part.folders) folders.push({ name: folder.name, ...(await keepAll(folder)) });
      return { files: rows, folders };
    };
    for (const file of given) {
      let incoming: Incoming<unknown> | null = null;
      try {
        incoming = readImport(shape, JSON.parse(await file.text()), (one) => (props.isPack(one) ? one : null));
      } catch {
        /* counted below */
      }
      if (!incoming) {
        failed++;
        continue;
      }
      const kept = await keepAll(incoming),
        count = countIncoming(kept);
      if (count === 0) failed++;
      came += count;
      // A pack's id is its own: one already here is the same pack, moved to where the file has it.
      put(placeImport(seen.current.library, [], kept, to, props.newId).library);
    }
    return { came, failed };
  };

  return (
    <Files
      words={{
        all: 'Rulepacks',
        one: 'rulepack',
        updated: 'By last added',
        open: props.useLabel,
      }}
      sorts={['name', 'custom']}
      files={files}
      library={library}
      currentId={props.currentId ?? ''}
      sort={props.sort}
      setSort={props.setSort}
      detailOf={(pack) => pack.detail}
      textOf={(pack) => pack.detail}
      icon={<PackIcon />}
      open={props.use}
      addFolder={acts.addFolder}
      renameFolder={acts.renameFolder}
      move={acts.move}
      reorder={acts.reorder}
      lockOrder={acts.lockOrder}
      remove={(items) => {
        const removed = removeItems(seen.current.library, Object.keys(seen.current.files), items);
        put(removed.library);
        props.remove(removed.files);
      }}
      exportOut={exportOut}
      importIn={importIn}
      above={
        (props.offered.length > 0 || said) && (
          <div className="library-offers">
            {props.offered.map((offer) => (
              <div key={offer.key} className="library-offer" data-offered={offer.key}>
                <span className="library-offer-says">
                  <strong>{offer.name}</strong>
                  <span className="muted small">{offer.detail}</span>
                </span>
                <span className="muted small">{offer.says}</span>
                <button
                  className={offer.primary ? 'primary' : undefined}
                  disabled={busy !== null}
                  onClick={() => {
                    setBusy(offer.key);
                    void props.add(offer.key).then((error) => {
                      setSaid(error);
                      setBusy(null);
                    });
                  }}
                >
                  {busy === offer.key ? 'Fetching…' : offer.act}
                </button>
              </div>
            ))}
            {said && (
              <p className="error" role="alert">
                {said}
              </p>
            )}
          </div>
        )
      }
      frame={props.frame}
    />
  );
};
