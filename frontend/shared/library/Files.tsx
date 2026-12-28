import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent, type ReactNode } from 'react';
import {
  countFiles,
  filesIn,
  foldersIn,
  orderDiffers,
  pathOf,
  search,
  SORTS,
  within,
  type Folder,
  type Item,
  type Kept,
  type Library,
  type Sort,
  type SortBy,
} from './library';

/** What is asked for when Export is pressed: one file, a folder (null is everything), or what is chosen. */
export type Export = { name: string } & ({ file: string } | { folder: string | null } | { items: Item[] });

export type FilesProps<T extends Kept> = {
  /**
   * What the site calls what it keeps: the top of the path, one of them, and how the last-changed order
   * is named. The file in use (the game on the table, the theme worn) is tagged the same in every
   * library: Active.
   */
  words: { all: string; one: string; updated: string; open?: string };
  files: Record<string, T>;
  library: Library;
  /** The file that is open. */
  currentId: string;
  sort: Sort;
  setSort: (sort: Sort) => void;
  /** What a file is, in a line under the list when it alone is chosen. */
  detailOf: (file: T) => string;
  /** What else a search finds a file by, beside its name. */
  textOf?: (file: T) => string;
  icon: ReactNode;

  /** The orders the list may be put in, where a kind of file has no dates to go by; all of them if not said. */
  sorts?: readonly SortBy[];
  /** Makes a file in a folder and opens it behind the pane; answers its id. Left out where files only come in. */
  create?: (folder: string | null) => string;
  /** Opens a file and shuts the pane. */
  open: (id: string) => void;
  /** Left out where a file's name is not the browser's to change (a rulepack's). */
  rename?: (id: string, name: string) => void;
  addFolder: (parent: string | null) => { id: string; name: string };
  renameFolder: (id: string, name: string) => void;
  move: (items: readonly Item[], to: string | null) => void;
  reorder: (ids: readonly string[], to: string | null, before: string | null, sort: Sort) => void;
  lockOrder: (sort: Sort) => void;
  /** Left out where a second copy of a file means nothing (a rulepack). */
  copy?: (items: readonly Item[], to: string | null) => Item[];
  remove: (items: readonly Item[]) => void;
  exportOut: (what: Export) => void;
  /** Reads files into a folder; answers how many of what is kept came in, and how many files held none. */
  importIn: (files: File[], to: string | null) => Promise<{ came: number; failed: number }>;
  /** Whether an exported file carries what it needs to open elsewhere (a rulepack), if the site has such a thing. */
  carry?: { on: boolean; set: (on: boolean) => void; label: string; title: string };
  /** More buttons for the foot of the pane, the site's own. */
  extra?: ReactNode;
  /** What else is done to the one chosen file, beside opening it. */
  acts?: readonly { label: string; title?: string; run: (id: string) => void }[];
  /** What stands above the list: what is on offer but not yet kept. */
  above?: ReactNode;
  /** The pane itself: each site has its own. */
  frame: (parts: { footer: ReactNode; children: ReactNode }) => ReactNode;
};

/** What the one in use is tagged, whatever it is. */
export const ACTIVE = 'Active';

const keyOf = (item: Item) => `${item.kind}:${item.id}`;
const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

/** `count` is how many files a folder holds, however deep; a file has none. */
type Row = Item & { name: string; detail: string; where: string; current: boolean; depth: number; count?: number };

/** What several chosen rows are, in a line: how many files, how many folders and what those hold. */
const summary = (picked: readonly Row[], one: string): string => {
  const folders = picked.filter((row) => row.kind === 'folder');
  const files = picked.length - folders.length;
  const inside = folders.reduce((sum, row) => sum + (row.count ?? 0), 0);
  return [
    files ? plural(files, one) : null,
    folders.length ? `${plural(folders.length, 'folder')} holding ${plural(inside, one)}` : null,
  ]
    .filter(Boolean)
    .join(' and ');
};

const FolderIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
);

/**
 * Everything a site keeps in this browser, in folders, as files are kept on a disk. A press
 * chooses, a double press opens; several are chosen with Ctrl and Shift, by the mouse or the arrow
 * keys, as anywhere files are; what is chosen is renamed, cut, copied, pasted, dragged into a
 * folder, exported or deleted, all of it together. A folder goes out as one file with all that is in it, and comes
 * back so.
 */
/** A control kept in the layout while it has nothing to act on: unseen, and out of the keyboard's way. */
const away = (hidden: boolean) =>
  hidden ? { 'data-away': '', tabIndex: -1, 'aria-hidden': true, disabled: true } : {};

export const Files = <T extends Kept>(props: FilesProps<T>) => {
  const { words, files, library, currentId, sort, setSort, detailOf, textOf, carry } = props;
  const [folder, setFolder] = useState<string | null>(() => library.places[currentId] ?? null);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [unfolded, setUnfolded] = useState<string[]>([]);
  const [renaming, setRenaming] = useState<{ key: string; name: string } | null>(null);
  const [clipboard, setClipboard] = useState<{ cut: boolean; items: Item[] } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  // Where among the files a dragged one would be set down: beside which, and on which side of it.
  const [slot, setSlot] = useState<{ id: string; after: boolean } | null>(null);
  // Whether the list as sorted is some other order than the one kept by hand: only then is there anything to save.
  const unsaved = useMemo(() => sort.by !== 'custom' && orderDiffers(library, files, sort), [library, files, sort]);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  // Where a range chosen with Shift starts, and the row the keyboard is on (shown only while the keyboard moves it).
  const anchor = useRef<string | null>(null);
  const [cursor, setCursor] = useState<{ key: string; keyed: boolean } | null>(null);
  const list = useRef<HTMLUListElement>(null);

  // A folder deleted from under the pane leaves it at the top.
  const here = folder !== null && library.folders[folder] ? folder : null;
  const path = pathOf(library, here);
  const searching = query.trim() !== '';

  const rows = useMemo((): Row[] => {
    const whereOf = (parent: string | null) =>
      pathOf(library, parent)
        .map((part) => part.name)
        .join(' / ');
    const folderRow = (item: Folder, depth: number): Row => ({
      kind: 'folder',
      id: item.id,
      name: item.name,
      detail: plural(countFiles(library, files, item.id), words.one),
      count: countFiles(library, files, item.id),
      where: whereOf(item.parent),
      current: within(library, item.id).has(library.places[currentId] ?? ''),
      depth,
    });
    const fileRow = (item: T, depth: number): Row => ({
      kind: 'file',
      id: item.id,
      name: item.name,
      detail: detailOf(item),
      where: whereOf(library.places[item.id] ?? null),
      current: item.id === currentId,
      depth,
    });
    if (searching) {
      const found = search(library, files, query, textOf);
      return [...found.folders.map((item) => folderRow(item, 0)), ...found.files.map((item) => fileRow(item, 0))];
    }
    // A folder that is unfolded has what is in it listed beneath it, a step in.
    const list = (parent: string | null, depth: number): Row[] => [
      ...foldersIn(library, parent, sort).flatMap((item) => [
        folderRow(item, depth),
        ...(unfolded.includes(item.id) && depth < 32 ? list(item.id, depth + 1) : []),
      ]),
      ...filesIn(library, files, parent, sort).map((item) => fileRow(item, depth)),
    ];
    return list(here, 0);
  }, [library, files, here, query, searching, currentId, unfolded, sort, detailOf, textOf, words.one]);

  const picked = rows.filter((row) => chosen.includes(keyOf(row)));
  const one = picked.length === 1 ? picked[0]! : null;
  // What the preview under the list says: the one chosen file, or the last one while the preview eases shut.
  const shown: { id: string; name: string; detail: string } | null =
    one?.kind === 'file'
      ? one
      : picked.length > 1
        ? { id: 'many', name: `${picked.length} chosen`, detail: summary(picked, words.one) }
        : null;
  const [told, setTold] = useState(shown);
  if (shown && (told?.id !== shown.id || told.name !== shown.name || told.detail !== shown.detail)) setTold(shown);

  const choose = (keys: string[]) => {
    setChosen(keys);
    setDeleting(false);
  };

  const go = (to: string | null) => {
    setFolder(to);
    setQuery('');
    setCursor(null);
    anchor.current = null;
    choose([]);
    setRenaming(null);
  };

  const openRow = (row: Row) => (row.kind === 'folder' ? go(row.id) : props.open(row.id));

  /** The rows from one to another, whichever comes first; only the second if the first is no longer listed. */
  const span = (from: string, to: string): string[] => {
    const all = rows.map(keyOf);
    const [first, last] = [all.indexOf(from), all.indexOf(to)].sort((a, b) => a - b);
    return first! >= 0 ? all.slice(first, last! + 1) : [to];
  };
  const toggle = (key: string) => choose(chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key]);

  // As files are chosen anywhere: a press chooses one, Ctrl adds or takes away one, Shift chooses
  // from the last one pressed to this one, and Ctrl with Shift adds that stretch to what is chosen.
  const press = (row: Row, event: MouseEvent) => {
    const key = keyOf(row);
    const mod = event.ctrlKey || event.metaKey;
    setCursor({ key, keyed: false });
    if (event.shiftKey && anchor.current) {
      const stretch = span(anchor.current, key);
      return choose(mod ? [...new Set([...chosen, ...stretch])] : stretch);
    }
    anchor.current = key;
    if (mod) toggle(key);
    else choose([key]);
  };

  // And by the keyboard: the arrows, Home and End move and choose; with Shift they stretch what is
  // chosen; with Ctrl they move without choosing, and Space then adds or takes away the row they are on.
  const step = (event: KeyboardEvent): boolean => {
    const all = rows.map(keyOf);
    if (all.length === 0 || event.altKey) return false;
    const from = all.indexOf(cursor?.key ?? chosen.at(-1) ?? '');
    const last = all.length - 1;
    const at =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? last
          : event.key === 'ArrowDown'
            ? Math.min(last, from + 1)
            : event.key === 'ArrowUp'
              ? from < 0
                ? last
                : Math.max(0, from - 1)
              : -1;
    if (at < 0) return false;
    const to = all[at]!;
    setCursor({ key: to, keyed: true });
    if (event.shiftKey) {
      anchor.current ??= all[Math.max(0, from)]!;
      choose(span(anchor.current, to));
    } else if (!(event.ctrlKey || event.metaKey)) {
      anchor.current = to;
      choose([to]);
    }
    return true;
  };
  useEffect(() => {
    if (cursor?.keyed) list.current?.querySelector('[data-cursor]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  const fold = (id: string) =>
    setUnfolded((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]));

  const renames = (row: Row | undefined | null): row is Row => !!row && (row.kind === 'folder' || !!props.rename);
  const startRename = (row: Row) => renames(row) && setRenaming({ key: keyOf(row), name: row.name });
  const finishRename = () => {
    if (!renaming) return;
    const row = rows.find((other) => keyOf(other) === renaming.key);
    const name = renaming.name.trim();
    if (row && name) (row.kind === 'folder' ? props.renameFolder : props.rename)?.(row.id, name);
    setRenaming(null);
  };

  const paste = () => {
    if (!clipboard) return;
    if (clipboard.cut) {
      props.move(clipboard.items, here);
      choose(clipboard.items.map(keyOf));
      setClipboard(null);
    } else if (props.copy) choose(props.copy(clipboard.items, here).map(keyOf));
    setQuery('');
  };

  const remove = () => {
    if (picked.length === 0) return;
    if (!deleting) return setDeleting(true);
    props.remove(picked);
    choose([]);
  };

  const exportOut = () => {
    if (one?.kind === 'file') return props.exportOut({ name: one.name, file: one.id });
    const name = one?.name ?? path.at(-1)?.name ?? words.all;
    if (one) return props.exportOut({ name, folder: one.id });
    if (picked.length) return props.exportOut({ name, items: picked.map(({ kind, id }) => ({ kind, id })) });
    props.exportOut({ name, folder: here });
  };

  const importIn = async (given: File[]) => {
    const { came, failed } = await props.importIn(given, here);
    setNote(
      failed
        ? { error: true, text: `${plural(failed, 'file')} held nothing exported from here.` }
        : { error: false, text: `${plural(came, words.one)} imported.` },
    );
  };

  // The keys of a file browser, while nothing is being typed.
  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  keys.current = (event) => {
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    const mod = event.ctrlKey || event.metaKey;
    const done = () => event.preventDefault();
    if (step(event)) return done();
    if (
      event.code === 'Space' &&
      cursor &&
      target?.tagName !== 'BUTTON' &&
      rows.some((row) => keyOf(row) === cursor.key)
    ) {
      anchor.current = cursor.key;
      return (done(), toggle(cursor.key));
    }
    if (mod && event.code === 'KeyA') return (done(), choose(rows.map(keyOf)));
    if (mod && (event.code === 'KeyX' || (event.code === 'KeyC' && props.copy)) && picked.length)
      return (
        done(),
        setClipboard({ cut: event.code === 'KeyX', items: picked.map(({ kind, id }) => ({ kind, id })) })
      );
    if (mod && event.code === 'KeyV' && clipboard) return (done(), paste());
    if (mod || event.altKey) return;
    if (event.key === 'Enter' && one) return (done(), deleting ? remove() : openRow(one));
    if (event.key === 'ArrowRight' && one?.kind === 'folder' && !unfolded.includes(one.id))
      return (done(), fold(one.id));
    if (event.key === 'ArrowLeft' && one?.kind === 'folder' && unfolded.includes(one.id)) return (done(), fold(one.id));
    if (event.key === 'F2' && one) return (done(), startRename(one));
    if (event.key === 'Delete' && picked.length) return (done(), remove());
    if (event.key === 'Backspace' && here !== null && !searching) return (done(), go(path.at(-2)?.id ?? null));
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Rows are dragged onto a folder, in the list or in the path above it; files from outside are imported.
  const dropOn = (to: string | null) => ({
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setOver(to ?? 'top');
    },
    onDragLeave: () => setOver(null),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setOver(null);
      if (event.dataTransfer.files.length) return void importIn([...event.dataTransfer.files]);
      props.move(picked, to);
      choose([]);
    },
  });

  // A file dragged onto another is set down beside it, above or below as the pointer is in its upper
  // or lower half, in that file's folder. The order made is that folder's own from then on, and the
  // list goes over to it; folders dragged along only change folder.
  const dropBeside = (row: Row) => ({
    onDragOver: (event: DragEvent) => {
      if (event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      event.stopPropagation();
      const box = event.currentTarget.getBoundingClientRect();
      const after = event.clientY > box.top + box.height / 2;
      if (slot?.id !== row.id || slot.after !== after) setSlot({ id: row.id, after });
    },
    onDragLeave: () => setSlot(null),
    onDrop: (event: DragEvent) => {
      if (event.dataTransfer.files.length) return;
      event.preventDefault();
      event.stopPropagation();
      const after = slot?.id === row.id ? slot.after : false;
      setSlot(null);
      const to = library.places[row.id] ?? null;
      const moving = picked.filter((item) => item.kind === 'file').map((item) => item.id);
      if (moving.includes(row.id) && moving.length === 1) return;
      const beside = filesIn(library, files, to, sort)
        .map((file) => file.id)
        .filter((id) => !moving.includes(id) || id === row.id);
      const at = beside.indexOf(row.id) + (after ? 1 : 0);
      const before = beside.slice(at).find((id) => !moving.includes(id)) ?? null;
      props.move(
        picked.filter((item) => item.kind === 'folder'),
        to,
      );
      props.reorder(moving, to, before, sort);
      if (sort.by !== 'custom') setSort({ ...sort, by: 'custom' });
    },
  });

  const sortLabel: Record<SortBy, string> = {
    name: 'By name',
    created: 'By date created',
    updated: words.updated,
    custom: 'Custom order',
  };
  const cutKeys = clipboard?.cut ? clipboard.items.map(keyOf) : [];
  const held = picked.reduce((sum, row) => sum + (row.kind === 'file' ? 1 : countFiles(library, files, row.id)), 0);

  const some = picked.length > 0;
  const footer = (
    <>
      {props.create && <button onClick={() => choose([`file:${props.create!(here)}`])}>New {words.one}</button>}
      <button
        onClick={() => {
          const made = props.addFolder(here);
          setQuery('');
          choose([`folder:${made.id}`]);
          setRenaming({ key: `folder:${made.id}`, name: made.name });
        }}
      >
        New folder
      </button>
      <button className="ghost" onClick={() => picker.current?.click()}>
        Import
      </button>
      <button className="ghost" onClick={exportOut}>
        {picked.length > 1
          ? `Export ${picked.length}`
          : picked.length
            ? 'Export'
            : path.length
              ? 'Export folder'
              : 'Export all'}
      </button>
      {carry && (
        <label className="check small" title={carry.title}>
          <input type="checkbox" checked={carry.on} onChange={(event) => carry.set(event.target.checked)} />
          {carry.label}
        </label>
      )}
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        accept=".json,application/json"
        aria-label="Files to import"
        onChange={(event) => {
          const given = [...(event.target.files ?? [])];
          event.target.value = '';
          if (given.length) void importIn(given);
        }}
      />
      {props.extra}
      <span className="spacer" />
      {clipboard && (
        <button onClick={paste} title={clipboard.cut ? 'Move here' : 'Copy here'}>
          Paste {clipboard.items.length}
        </button>
      )}
      {/* What is done to the chosen is always there, unseen while nothing is chosen: the foot keeps its
          height, so the list does not move under the pointer between one click and the next. */}
      <button className="ghost" {...away(!renames(one))} onClick={() => one && startRename(one)}>
        Rename
      </button>
      {props.copy && (
        <button className="ghost" {...away(!some)} onClick={() => setClipboard({ cut: false, items: picked })}>
          Copy
        </button>
      )}
      <button className="ghost" {...away(!some)} onClick={() => setClipboard({ cut: true, items: picked })}>
        Cut
      </button>
      <button
        className={deleting ? 'danger' : 'ghost'}
        {...away(!some)}
        onClick={remove}
        onBlur={() => setDeleting(false)}
      >
        {deleting ? `Delete ${plural(held, words.one)} for good?` : 'Delete'}
      </button>
      {props.acts?.map((act) => (
        <button
          key={act.label}
          title={act.title}
          {...away(one?.kind !== 'file')}
          onClick={() => one?.kind === 'file' && act.run(one.id)}
        >
          {act.label}
        </button>
      ))}
      <button className="primary" {...away(!one)} onClick={() => one && openRow(one)}>
        {one?.kind === 'folder' ? 'Open' : (words.open ?? 'Open')}
      </button>
    </>
  );

  const children = (
    <>
      <div className="files-bar">
        <nav className="crumbs" aria-label="Folder">
          <button
            className="ghost"
            data-over={over === 'top' || undefined}
            disabled={!path.length && !searching}
            onClick={() => go(null)}
            {...dropOn(null)}
          >
            {words.all}
          </button>
          {path.map((part) => (
            <span key={part.id}>
              <span className="muted">/</span>
              <button
                className="ghost"
                data-over={over === part.id || undefined}
                disabled={part.id === here && !searching}
                onClick={() => go(part.id)}
                {...dropOn(part.id)}
              >
                {part.name}
              </button>
            </span>
          ))}
        </nav>
        <div className="files-sort">
          <select
            aria-label="Order"
            title="The order they are listed in"
            value={sort.by}
            onChange={(event) => setSort({ ...sort, by: event.target.value as SortBy })}
          >
            {(props.sorts ?? SORTS).map((by) => (
              <option key={by} value={by}>
                {sortLabel[by]}
              </option>
            ))}
          </select>
          {sort.by === 'custom' ? (
            <span className="muted small">Drag to reorder</span>
          ) : (
            <>
              <button
                className="ghost icon-button"
                aria-label={sort.descending ? 'Descending' : 'Ascending'}
                title={sort.descending ? 'Descending: press for ascending' : 'Ascending: press for descending'}
                onClick={() => setSort({ ...sort, descending: !sort.descending })}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={sort.descending ? 'M12 5v14M6 13l6 6 6-6' : 'M12 19V5M6 11l6-6 6 6'} />
                </svg>
              </button>
              {unsaved && (
                <button
                  className="ghost icon-button"
                  aria-label="Save as the custom order"
                  title="Save this order as the custom order, in every folder"
                  onClick={() => props.lockOrder(sort)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM8 4v5h7V4M8 20v-6h8v6" />
                  </svg>
                </button>
              )}
            </>
          )}
        </div>
        <input
          type="search"
          placeholder="Search"
          aria-label={`Search every ${words.one} and folder`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            choose([]);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query) {
              event.stopPropagation();
              setQuery('');
            }
          }}
        />
      </div>

      {props.above}
      <div className="files-stack">
        <ul
          ref={list}
          className="files"
          aria-multiselectable="true"
          onClick={(event) => event.target === event.currentTarget && choose([])}
          onDragOver={(event) => event.dataTransfer.types.includes('Files') && event.preventDefault()}
          onDrop={(event) => {
            if (!event.dataTransfer.files.length) return;
            event.preventDefault();
            void importIn([...event.dataTransfer.files]);
          }}
        >
          {rows.map((row) => {
            const key = keyOf(row);
            const drop =
              row.kind === 'folder' ? (chosen.includes(key) ? {} : dropOn(row.id)) : searching ? {} : dropBeside(row);
            return (
              <li
                key={key}
                data-kind={row.kind}
                data-chosen={chosen.includes(key) || undefined}
                data-cursor={(cursor?.keyed && cursor.key === key) || undefined}
                aria-selected={chosen.includes(key)}
                data-current={row.current || undefined}
                data-cut={cutKeys.includes(key) || undefined}
                data-over={over === row.id || undefined}
                data-slot={slot?.id === row.id ? (slot.after ? 'after' : 'before') : undefined}
                onDragEnd={() => setSlot(null)}
                style={{ paddingLeft: `${0.3 + row.depth * 1.3}rem` }}
                draggable={renaming?.key !== key}
                onDragStart={(event) => {
                  // One of several chosen takes the rest along, and says how many; any other goes alone.
                  const many = chosen.includes(key) ? picked.length : 1;
                  if (!chosen.includes(key)) choose([key]);
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', many > 1 ? `${many} items` : row.name);
                  if (many > 1) {
                    const badge = document.createElement('div');
                    badge.className = 'files-drag';
                    badge.textContent = `${many} items`;
                    document.body.append(badge);
                    event.dataTransfer.setDragImage(badge, -10, -10);
                    setTimeout(() => badge.remove());
                  }
                }}
                onClick={(event) => press(row, event)}
                onDoubleClick={() => renaming?.key !== key && openRow(row)}
                {...drop}
              >
                {row.kind === 'folder' && !searching ? (
                  <button
                    className="fold"
                    aria-label={unfolded.includes(row.id) ? `Fold ${row.name}` : `Unfold ${row.name}`}
                    aria-expanded={unfolded.includes(row.id)}
                    onClick={(event) => {
                      event.stopPropagation();
                      fold(row.id);
                    }}
                    onDoubleClick={(event) => event.stopPropagation()}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </button>
                ) : (
                  <span className="fold" />
                )}
                {row.kind === 'folder' ? <FolderIcon /> : props.icon}
                {/* A row is a name: a folder says how many files it holds, however deep, in a badge. */}
                {row.count !== undefined && (
                  <span className="file-count" title={row.detail}>
                    {row.count}
                  </span>
                )}
                {renaming?.key === key ? (
                  <input
                    autoFocus
                    className="grow"
                    value={renaming.name}
                    aria-label="Name"
                    onFocus={(event) => event.target.select()}
                    onChange={(event) => setRenaming({ key, name: event.target.value })}
                    onBlur={finishRename}
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') finishRename();
                      if (event.key === 'Escape') setRenaming(null);
                      if (event.key === 'Enter' || event.key === 'Escape') event.stopPropagation();
                    }}
                  />
                ) : (
                  <span className="file-name">
                    <strong>{row.name}</strong>
                    {searching && row.where && <span className="muted"> in {row.where}</span>}
                  </span>
                )}
                {row.current && (
                  <span className="file-tag" title={row.kind === 'file' ? undefined : 'Holds the active one'}>
                    {row.kind === 'file' ? ACTIVE : `${ACTIVE} inside`}
                  </span>
                )}
              </li>
            );
          })}
          {rows.length === 0 && <li className="files-none muted">{searching ? 'Nothing found' : 'Empty'}</li>}
        </ul>
        {/* What one chosen file is goes under the list, not on its row. */}
        {/* It opens and shuts by easing; while it shuts it still says what it last said. */}
        <div className="file-preview-fold" data-open={shown ? '' : undefined} aria-hidden={!shown}>
          <div>
            {told && (
              <p className="file-preview muted">
                <strong>{told.name}</strong>
                <span>{told.detail}</span>
              </p>
            )}
          </div>
        </div>
      </div>
      {note && (
        <p className={note.error ? 'error' : 'muted small'} role={note.error ? 'alert' : 'status'}>
          {note.text}
        </p>
      )}
    </>
  );

  return <>{props.frame({ footer, children })}</>;
};
