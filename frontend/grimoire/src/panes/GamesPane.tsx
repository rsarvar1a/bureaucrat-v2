import { useCallback, useMemo } from 'react';
import { Files, type Export, type FilesProps } from '@shared/library/Files';
import { bundleOf, bundleOfItems, gamesOfBundle, textOf } from '../game/library';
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

const WORDS = {
  all: 'Games',
  one: 'game',
  updated: 'By last played',
};

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const when = (time: number) =>
  new Date(time).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const GameIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/**
 * Every game kept in this browser, in folders, as files are kept on a disk: the first tab of the
 * library (`LibraryPane.tsx`), which is the pane both sites
 * share (`frontend/shared/library/Files.tsx`), given the grimoire's games and how one is written
 * to a file and read from one.
 */
export const GamesTab = ({ frame }: { frame: FilesProps<Game>['frame'] }) => {
  const store = useGames();
  const { games, library, currentId } = store;
  const close = useUi((state) => state.close);
  const sort = useSettings((state) => state.gamesSort);
  const carryPack = useSettings((state) => state.carryPack);
  const setSetting = useSettings((state) => state.set);

  // A game's script is named from the list of rulepacks, so no pack but the table's need be read.
  const installed = usePacks((state) => state.installed);
  const titleOf = useMemo(() => {
    const packs = new Map(installed.map((info) => [info.id, info.scripts]));
    return (item: Game) => scriptTitle(item.script, packs.get(item.pack));
  }, [installed]);
  const detailOf = useCallback(
    (item: Game) => `${titleOf(item)} · ${plural(item.seats.length, 'seat')} · ${when(item.updatedAt)}`,
    [titleOf],
  );
  const found = useMemo(() => textOf(titleOf), [titleOf]);

  // A file carries the pictures its games use, so a background goes wherever the game does.
  const exportOut = (what: Export) => {
    // And, if asked, the rulepacks they are games of, so the file opens anywhere.
    const carried = async (of: Game[]) => (carryPack ? { packs: await packsFor(of.map((item) => item.pack)) } : {});
    if ('file' in what) {
      const game = games[what.file];
      if (!game) return;
      return void save(game.name, async () => ({
        ...game,
        assets: await exportAssets(backgroundAssets([game])),
        ...(await carried([game])),
      }));
    }
    const file =
      'items' in what
        ? bundleOfItems(library, games, what.items, what.name)
        : bundleOf(library, games, what.folder, what.name);
    const within = gamesOfBundle(file);
    void save(what.name, async () => ({
      ...file,
      assets: await exportAssets(backgroundAssets(within)),
      ...(await carried(within)),
    }));
  };

  const importIn = async (files: File[], to: string | null) => {
    let came = 0;
    let failed = 0;
    for (const file of files) {
      let count: number | null = null;
      try {
        const raw: unknown = JSON.parse(await file.text());
        await importAssets(raw).catch(() => {});
        await keepCarried(raw).catch(() => 0);
        count = store.importInto(raw, to);
      } catch {
        /* counted below */
      }
      if (count === null) failed++;
      else came += count;
    }
    return { came, failed };
  };

  return (
    <Files
      words={WORDS}
      files={games}
      library={library}
      currentId={currentId}
      sort={sort}
      setSort={(gamesSort) => setSetting({ gamesSort })}
      detailOf={detailOf}
      textOf={found}
      icon={<GameIcon />}
      create={store.create}
      open={(id) => {
        store.select(id);
        close();
      }}
      rename={store.rename}
      addFolder={(parent) => {
        const id = store.addFolder(parent);
        return { id, name: useGames.getState().library.folders[id]?.name ?? '' };
      }}
      renameFolder={store.renameFolder}
      move={store.move}
      reorder={store.reorder}
      lockOrder={store.lockOrder}
      copy={store.copy}
      remove={store.removeItems}
      exportOut={exportOut}
      importIn={importIn}
      carry={{
        on: carryPack,
        set: (on) => setSetting({ carryPack: on }),
        label: 'with rulepack',
        title: 'An exported file then opens in a browser that does not have the rulepack. It is much larger.',
      }}
      frame={frame}
    />
  );
};
