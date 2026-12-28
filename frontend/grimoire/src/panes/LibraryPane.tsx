import { useMemo, useState, type ReactNode } from 'react';
import { PacksTab, type Offer, type PackRow } from '@shared/library/PacksTab';
import { ScriptsTab } from '@shared/library/ScriptsTab';
import { copyOf, editionOf, keptAs } from '@shared/library/scripts';
import { Tabs } from '@shared/library/Tabs';
import { ThemesTab } from '@shared/library/ThemesTab';
import { Modal } from '../components/Modal';
import { readScript } from '../game/load';
import { setScript } from '../game/reduce';
import { packKey, packTitle, revivePack } from '../pack/revive';
import { PACK_FORMAT } from '../pack/types';
import { apply, useGame } from '../store/games';
import { usePack } from '../store/hooks';
import { layScript, TABS, useLibrary } from '../store/library';
import { fetchBundled, keyInUse, usePacks } from '../store/packs';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';
import { GamesTab } from './GamesPane';
import { packDetail, playWith, useBundled } from './Rulepacks';
import { ThemeEditor } from './ThemeEditor';

const newId = () => crypto.randomUUID();
type Frame = (parts: { footer: ReactNode; children: ReactNode }) => ReactNode;

const Scripts = ({ frame }: { frame: Frame }) => {
  const game = useGame();
  const pack = usePack();
  const close = useUi((state) => state.close);
  const shelf = useLibrary((state) => state.scripts);
  const setShelf = useLibrary((state) => state.setScripts);
  const sort = useLibrary((state) => state.sorts.scripts);
  const setSort = useLibrary((state) => state.setSort);
  const on = game.script;
  const edition = on.kind === 'edition' ? pack.scripts.find((own) => own.id === on.edition) : undefined;
  return (
    <ScriptsTab
      shelf={shelf}
      setShelf={setShelf}
      currentId={
        (game.script.kind === 'custom'
          ? keptAs(shelf.files, game.script.raw)
          : edition && copyOf(shelf.files, pack.id, edition)
        )?.id ?? null
      }
      sort={sort}
      setSort={(next) => setSort('scripts', next)}
      newId={newId}
      played="game"
      // The game takes a copy: the kept script may change or go and the game is as it was.
      use={(script) => {
        // A faithful copy of one of the pack's own scripts is that script.
        const from = editionOf(script, pack.id, pack.scripts);
        if (from) apply((g) => setScript(g, { kind: 'edition', edition: from.id }, pack));
        else if (layScript(readScript(JSON.stringify(script.raw), pack), script.name, pack) !== null) return;
        close();
      }}
      frame={frame}
    />
  );
};

const Packs = ({ frame }: { frame: Frame }) => {
  const game = useGame();
  const close = useUi((state) => state.close);
  const installed = usePacks((state) => state.installed);
  const using = usePacks((state) => state.using);
  const library = useLibrary((state) => state.packs);
  const setLibrary = useLibrary((state) => state.setPacks);
  const sort = useLibrary((state) => state.sorts.packs);
  const setSort = useLibrary((state) => state.setSort);
  const carried = useBundled();
  // A printing is a file of its own: two of one pack sit side by side.
  const rows = useMemo(
    () =>
      installed.map(
        (info): PackRow => ({
          id: info.key,
          name: packTitle(info),
          detail: packDetail(info),
          createdAt: 0,
          updatedAt: 0,
        }),
      ),
    [installed],
  );
  const have = new Set(installed.map((info) => info.key));
  const offered = carried
    .filter((info) => !have.has(info.key))
    .map(
      (info): Offer => ({
        key: info.key,
        name: packTitle(info),
        detail: packDetail(info),
        says: 'Comes with this site',
        act: 'Add',
        primary: true,
      }),
    );
  return (
    <PacksTab
      packs={rows}
      currentId={keyInUse({ installed, using }, game.pack)}
      library={library}
      setLibrary={setLibrary}
      sort={sort}
      setSort={(next) => setSort('packs', next)}
      newId={newId}
      useLabel="Use for this game"
      use={(key) => void playWith(key).then(close)}
      remove={(keys) => keys.forEach((key) => void usePacks.getState().remove(key))}
      fileOf={(key) => usePacks.getState().file(key)}
      isPack={(raw) => !!raw && typeof raw === 'object' && (raw as { format?: unknown }).format === PACK_FORMAT}
      // Kept beside whatever printing of it is in use: the games of it are drawn as they were.
      keep={async (raw) => {
        const read = revivePack(raw);
        if (!read.ok) return null;
        await usePacks.getState().install(read.pack, true);
        return packKey(read.pack);
      }}
      shape={{ format: 'grimoire.rulepacks', holds: 'packs' }}
      offered={offered}
      add={async (key) => {
        const info = carried.find((one) => one.key === key);
        const pack = info ? await fetchBundled(info) : null;
        if (!pack) return 'That rulepack could not be fetched.';
        await usePacks.getState().install(pack, true);
        return null;
      }}
      frame={frame}
    />
  );
};

const Themes = ({ frame }: { frame: Frame }) => {
  const settings = useSettings();
  const library = useLibrary((state) => state.themes);
  const setLibrary = useLibrary((state) => state.setThemes);
  const sort = useLibrary((state) => state.sorts.themes);
  const setSort = useLibrary((state) => state.setSort);
  const [editing, setEditing] = useState(false);
  if (editing)
    return frame({
      footer: (
        <>
          <button onClick={() => setEditing(false)}>← Themes</button>
          <span className="spacer" />
          <span className="muted">Applied as it is changed, and kept.</span>
        </>
      ),
      children: <ThemeEditor />,
    });
  return (
    <ThemesTab
      kept={settings}
      setKept={settings.patchThemes}
      worn={settings.theme === 'custom'}
      wear={() => settings.set({ theme: 'custom' })}
      library={library}
      setLibrary={setLibrary}
      sort={sort}
      setSort={(next) => setSort('themes', next)}
      newId={newId}
      edit={() => setEditing(true)}
      frame={frame}
    />
  );
};

/**
 * The library: everything this browser keeps for the grimoire, as files in folders, a tab for each
 * kind. Games, scripts, rulepacks and themes are managed here and nowhere else; what is chosen
 * elsewhere (the script and rulepack of a game, the theme in Settings) is chosen from what is kept here.
 */
export const LibraryPane = () => {
  const tab = useLibrary((state) => state.tab);
  const setTab = useLibrary((state) => state.setTab);
  const frame: Frame = ({ footer, children }) => (
    <Modal head={<Tabs tabs={TABS} at={tab} set={setTab} />} label="Library" size="wide" footer={footer}>
      {children}
    </Modal>
  );
  if (tab === 'scripts') return <Scripts frame={frame} />;
  if (tab === 'packs') return <Packs frame={frame} />;
  if (tab === 'themes') return <Themes frame={frame} />;
  return <GamesTab frame={frame} />;
};
