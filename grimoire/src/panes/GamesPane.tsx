import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { Modal } from '../components/Modal';
import {
  bundleOf,
  bundleOfItems,
  countGames,
  foldersIn,
  gamesIn,
  gamesOfBundle,
  pathOf,
  search,
  within,
  type Folder,
  type Item,
  orderDiffers,
  SORTS,
  type SortBy,
} from '../game/library';
import type { Game } from '../game/types';
import { backgroundAssets } from '../game/reduce';
import { scriptTitle } from '../game/script';
import { keepCarried, packsFor } from '../store/carried';
import { usePacks } from '../store/packs';
import { useSettings } from '../store/settings';
import { exportAssets, importAssets } from '../store/assets';
import { useGames } from '../store/games';
import { KINDS, saveFile } from '../store/save';
import { useUi } from '../store/ui';

const save = (name: string, make: () => Promise<unknown>) =>
  saveFile(`${name.replace(/[^\w.-]+/g, '_') || 'games'}.grimoire.json`, KINDS.games, async () =>
    JSON.stringify(await make(), null, 2),
  );

const SORT_LABEL: Record<SortBy, string> = {
  name: 'By name',
  created: 'By date created',
  updated: 'By last played',
  custom: 'Custom order',
};

const keyOf = (item: Item) => `${item.kind}:${item.id}`;
const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const when = (time: number) =>
  new Date(time).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

/** `count` is how many games a folder holds, however deep; a game has none. */
type Row = Item & { name: string; detail: string; where: string; current: boolean; depth: number; count?: number };

const FolderIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
);

const GameIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/**
 * Every game kept in this browser, in folders, as files are kept on a disk. A press chooses, a
 * double press opens; what is chosen is renamed, cut, copied, pasted, dragged into a folder,
 * exported or deleted. A folder goes out as one file with all that is in it, and comes back so.
 */
export const GamesPane = () => {
  const store = useGames();
  const { games, library, currentId } = store;
  const close = useUi((state) => state.close);
  const [folder, setFolder] = useState<string | null>(() => library.places[currentId] ?? null);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [unfolded, setUnfolded] = useState<string[]>([]);
  const [renaming, setRenaming] = useState<{ key: string; name: string } | null>(null);
  const [clipboard, setClipboard] = useState<{ cut: boolean; items: Item[] } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  // Where among the games a dragged one would be set down: beside which, and on which side of it.
  const [slot, setSlot] = useState<{ id: string; after: boolean } | null>(null);
  const sort = useSettings((state) => state.gamesSort);
  // Whether the list as sorted is some other order than the one kept by hand: only then is there anything to save.
  const unsaved = useMemo(() => sort.by !== 'custom' && orderDiffers(library, games, sort), [library, games, sort]);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const anchor = useRef<string | null>(null);

  // A folder deleted from under the pane leaves it at the top.
  const here = folder !== null && library.folders[folder] ? folder : null;
  const path = pathOf(library, here);
  const searching = query.trim() !== '';

  // A game's script is named from the list of rulepacks, so no pack but the table's need be read.
  const installed = usePacks((state) => state.installed);
  const rows = useMemo((): Row[] => {
    const packs = new Map(installed.map((info) => [info.id, info.scripts]));
    const titleOf = (item: Game) => scriptTitle(item.script, packs.get(item.pack));
    const whereOf = (parent: string | null) =>
      pathOf(library, parent)
        .map((part) => part.name)
        .join(' / ');
    const folderRow = (item: Folder, depth: number): Row => ({
      kind: 'folder',
      id: item.id,
      name: item.name,
      detail: plural(countGames(library, games, item.id), 'game'),
      count: countGames(library, games, item.id),
      where: whereOf(item.parent),
      current: within(library, item.id).has(library.places[currentId] ?? ''),
      depth,
    });
    const gameRow = (item: Game, depth: number): Row => ({
      kind: 'game',
      id: item.id,
      name: item.name,
      detail: `${titleOf(item)} · ${plural(item.seats.length, 'seat')} · ${when(item.updatedAt)}`,
      where: whereOf(library.places[item.id] ?? null),
      current: item.id === currentId,
      depth,
    });
    if (searching) {
      const found = search(library, games, query, titleOf);
      return [...found.folders.map((item) => folderRow(item, 0)), ...found.games.map((item) => gameRow(item, 0))];
    }
    // A folder that is unfolded has what is in it listed beneath it, a step in.
    const list = (parent: string | null, depth: number): Row[] => [
      ...foldersIn(library, parent, sort).flatMap((item) => [
        folderRow(item, depth),
        ...(unfolded.includes(item.id) && depth < 32 ? list(item.id, depth + 1) : []),
      ]),
      ...gamesIn(library, games, parent, sort).map((item) => gameRow(item, depth)),
    ];
    return list(here, 0);
  }, [library, games, here, query, searching, currentId, unfolded, installed, sort]);

  const picked = rows.filter((row) => chosen.includes(keyOf(row)));
  const one = picked.length === 1 ? picked[0]! : null;
  // What the preview under the list says: the one chosen game, or the last one while the preview eases shut.
  const shown = one?.kind === 'game' ? one : null;
  const [told, setTold] = useState(shown);
  if (shown && (told?.id !== shown.id || told.name !== shown.name || told.detail !== shown.detail)) setTold(shown);

  const choose = (keys: string[]) => {
    setChosen(keys);
    setDeleting(false);
  };

  const go = (to: string | null) => {
    setFolder(to);
    setQuery('');
    choose([]);
    setRenaming(null);
  };

  const openRow = (row: Row) => {
    if (row.kind === 'folder') return go(row.id);
    store.select(row.id);
    close();
  };

  const press = (row: Row, event: MouseEvent) => {
    const key = keyOf(row);
    if (event.shiftKey && anchor.current) {
      const keys = rows.map(keyOf);
      const [from, to] = [keys.indexOf(anchor.current), keys.indexOf(key)].sort((a, b) => a - b);
      if (from! >= 0) return choose(keys.slice(from, to! + 1));
    }
    anchor.current = key;
    if (event.ctrlKey || event.metaKey)
      choose(chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key]);
    else choose([key]);
  };

  const fold = (id: string) =>
    setUnfolded((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]));

  const startRename = (row: Row) => setRenaming({ key: keyOf(row), name: row.name });
  const finishRename = () => {
    if (!renaming) return;
    const row = rows.find((other) => keyOf(other) === renaming.key);
    const name = renaming.name.trim();
    if (row && name) (row.kind === 'folder' ? store.renameFolder : store.rename)(row.id, name);
    setRenaming(null);
  };

  const paste = () => {
    if (!clipboard) return;
    if (clipboard.cut) {
      store.move(clipboard.items, here);
      choose(clipboard.items.map(keyOf));
      setClipboard(null);
    } else choose(store.copy(clipboard.items, here).map(keyOf));
    setQuery('');
  };

  const remove = () => {
    if (picked.length === 0) return;
    if (!deleting) return setDeleting(true);
    store.removeItems(picked);
    choose([]);
  };

  // A file carries the pictures its games use, so a background goes wherever the game does.
  const carryPack = useSettings((state) => state.carryPack);
  const setSetting = useSettings((state) => state.set);
  const exportOut = async () => {
    const game = one?.kind === 'game' ? games[one.id] : undefined;
    // And, if asked, the rulepacks they are games of, so the file opens anywhere.
    const carried = async (of: Game[]) => (carryPack ? { packs: await packsFor(of.map((item) => item.pack)) } : {});
    if (game)
      return save(game.name, async () => ({
        ...game,
        assets: await exportAssets(backgroundAssets([game])),
        ...(await carried([game])),
      }));
    const name = one?.name ?? path.at(-1)?.name ?? 'Games';
    const file = one
      ? bundleOf(library, games, one.id, name)
      : picked.length
        ? bundleOfItems(library, games, picked, name)
        : bundleOf(library, games, here, name);
    const within = gamesOfBundle(file);
    return save(name, async () => ({
      ...file,
      assets: await exportAssets(backgroundAssets(within)),
      ...(await carried(within)),
    }));
  };

  const importIn = async (files: File[]) => {
    let came = 0;
    let failed = 0;
    for (const file of files) {
      let count: number | null = null;
      try {
        const raw: unknown = JSON.parse(await file.text());
        await importAssets(raw).catch(() => {});
        await keepCarried(raw).catch(() => 0);
        count = store.importInto(raw, here);
      } catch {
        /* counted below */
      }
      if (count === null) failed++;
      else came += count;
    }
    setNote(
      failed
        ? { error: true, text: `${plural(failed, 'file')} held nothing exported from here.` }
        : { error: false, text: `${plural(came, 'game')} imported.` },
    );
  };

  // The keys of a file browser, while nothing is being typed.
  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  keys.current = (event) => {
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    const mod = event.ctrlKey || event.metaKey;
    const done = () => event.preventDefault();
    if (mod && event.code === 'KeyA') return (done(), choose(rows.map(keyOf)));
    if (mod && (event.code === 'KeyC' || event.code === 'KeyX') && picked.length)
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
      store.move(picked, to);
      choose([]);
    },
  });

  // A game dragged onto another is set down beside it, above or below as the pointer is in its upper
  // or lower half, in that game's folder. The order made is that folder's own from then on, and the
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
      const moving = picked.filter((item) => item.kind === 'game').map((item) => item.id);
      if (moving.includes(row.id) && moving.length === 1) return;
      const beside = gamesIn(library, games, to, sort)
        .map((game) => game.id)
        .filter((id) => !moving.includes(id) || id === row.id);
      const at = beside.indexOf(row.id) + (after ? 1 : 0);
      const before = beside.slice(at).find((id) => !moving.includes(id)) ?? null;
      store.move(
        picked.filter((item) => item.kind === 'folder'),
        to,
      );
      store.reorder(moving, to, before, sort);
      if (sort.by !== 'custom') setSetting({ gamesSort: { ...sort, by: 'custom' } });
    },
  });

  const cutKeys = clipboard?.cut ? clipboard.items.map(keyOf) : [];
  const games_ = picked.reduce((sum, row) => sum + (row.kind === 'game' ? 1 : countGames(library, games, row.id)), 0);

  return (
    <Modal
      title="Games"
      size="wide"
      footer={
        <>
          <button onClick={() => choose([`game:${store.create(here)}`])}>New game</button>
          <button
            onClick={() => {
              const id = store.addFolder(here);
              setQuery('');
              choose([`folder:${id}`]);
              setRenaming({ key: `folder:${id}`, name: useGames.getState().library.folders[id]?.name ?? '' });
            }}
          >
            New folder
          </button>
          <button className="ghost" onClick={() => picker.current?.click()}>
            Import
          </button>
          <button className="ghost" onClick={() => void exportOut()}>
            {picked.length ? 'Export' : path.length ? 'Export folder' : 'Export all'}
          </button>
          <label
            className="check small"
            title="An exported file then opens in a browser that does not have the rulepack. It is much larger."
          >
            <input
              type="checkbox"
              checked={carryPack}
              onChange={(event) => setSetting({ carryPack: event.target.checked })}
            />
            with rulepack
          </label>
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            accept=".json,application/json"
            aria-label="Files to import"
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = '';
              if (files.length) void importIn(files);
            }}
          />
          <span className="spacer" />
          {clipboard && (
            <button onClick={paste} title={clipboard.cut ? 'Move here' : 'Copy here'}>
              Paste {clipboard.items.length}
            </button>
          )}
          {picked.length > 0 && (
            <>
              {one && (
                <button className="ghost" onClick={() => startRename(one)}>
                  Rename
                </button>
              )}
              <button className="ghost" onClick={() => setClipboard({ cut: false, items: picked })}>
                Copy
              </button>
              <button className="ghost" onClick={() => setClipboard({ cut: true, items: picked })}>
                Cut
              </button>
              <button className={deleting ? 'danger' : 'ghost'} onClick={remove} onBlur={() => setDeleting(false)}>
                {deleting ? `Delete ${plural(games_, 'game')} for good?` : 'Delete'}
              </button>
              {one && (
                <button className="primary" onClick={() => openRow(one)}>
                  Open
                </button>
              )}
            </>
          )}
        </>
      }
    >
      <div className="files-bar">
        <nav className="crumbs" aria-label="Folder">
          <button
            className="ghost"
            data-over={over === 'top' || undefined}
            disabled={!path.length && !searching}
            onClick={() => go(null)}
            {...dropOn(null)}
          >
            Games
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
            title="The order games are listed in"
            value={sort.by}
            onChange={(event) => setSetting({ gamesSort: { ...sort, by: event.target.value as SortBy } })}
          >
            {SORTS.map((by) => (
              <option key={by} value={by}>
                {SORT_LABEL[by]}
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
                onClick={() => setSetting({ gamesSort: { ...sort, descending: !sort.descending } })}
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
                  onClick={() => store.lockOrder(sort)}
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
          aria-label="Search every game and folder"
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

      <ul
        className="files"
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
              data-current={row.current || undefined}
              data-cut={cutKeys.includes(key) || undefined}
              data-over={over === row.id || undefined}
              data-slot={slot?.id === row.id ? (slot.after ? 'after' : 'before') : undefined}
              onDragEnd={() => setSlot(null)}
              style={{ paddingLeft: `${0.3 + row.depth * 1.3}rem` }}
              draggable={renaming?.key !== key}
              onDragStart={(event) => {
                if (!chosen.includes(key)) choose([key]);
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', row.name);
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
              {row.kind === 'folder' ? <FolderIcon /> : <GameIcon />}
              {/* A row is a name: a folder says how many games it holds, however deep, in a badge. */}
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
                <span className="file-tag">{row.kind === 'game' ? 'On the table' : 'Holds the table'}</span>
              )}
            </li>
          );
        })}
        {rows.length === 0 && <li className="files-none muted">{searching ? 'Nothing found' : 'Empty'}</li>}
      </ul>
      {/* What one chosen game is goes under the list, not on its row. */}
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
      {note && (
        <p className={note.error ? 'error' : 'muted small'} role={note.error ? 'alert' : 'status'}>
          {note.text}
        </p>
      )}
    </Modal>
  );
};
