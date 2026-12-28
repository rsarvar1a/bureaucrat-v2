// The library: everything this browser keeps for Feynmann, as files in folders, a tab for each kind.
// Scenarios, scripts, rulepacks and themes are all managed here and nowhere else; what is chosen
// elsewhere (the script of a scenario, the theme in Settings) is chosen from what is kept here.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PacksTab, type Offer, type PackRow } from '@shared/library/PacksTab';
import { ScriptsTab } from '@shared/library/ScriptsTab';
import { copyOf, editionOf, keptAs } from '@shared/library/scripts';
import { Tabs } from '@shared/library/Tabs';
import { ThemesTab } from '@shared/library/ThemesTab';
import { ThemeEditor } from '@shared/theme/ThemeEditor';
import type { ThemeKey } from '@shared/theme/theme';
import { useLayout } from '../layout/store';
import { TABS, useLibrary } from '../library/store';
import { isUpdate, revivePack } from '../pack/types';
import { bundledPacks, fetchBundled, storedPack, type Bundled } from '../packs';
import { useSettings } from '../settings/store';
import { useStore } from '../store';
import { Modal } from './Modal';
import { says, titleOf } from './Rulepacks';
import { ScenariosTab } from './Scenarios';

const newId = () => crypto.randomUUID();
/** The parts of a theme Feynmann draws anything in: it has no tokens to face and nothing to reveal. */
const PARTS = ['Page', 'Surfaces', 'Text', 'Accent', 'Teams'];
const TONES: ThemeKey[] = ['good', 'outsider', 'minion', 'evil', 'traveler'];

type Frame = (parts: { footer: ReactNode; children: ReactNode }) => ReactNode;

const Scripts = ({ frame, close }: { frame: Frame; close: () => void }) => {
  const shelf = useLibrary((s) => s.scripts),
    setShelf = useLibrary((s) => s.setScripts),
    sort = useLibrary((s) => s.sorts.scripts),
    setSort = useLibrary((s) => s.setSort);
  const on = useStore((s) => s.tree.script),
    pack = useStore((s) => s.pack),
    setScript = useStore((s) => s.setScript);
  const own = pack.scripts ?? [],
    edition = on?.kind === 'edition' ? own.find((one) => one.id === on.edition) : undefined;
  return (
    <ScriptsTab
      shelf={shelf}
      setShelf={setShelf}
      currentId={
        (on?.kind === 'custom' ? keptAs(shelf.files, on.raw) : edition && copyOf(shelf.files, pack.id, edition))?.id ??
        null
      }
      sort={sort}
      setSort={(next) => setSort('scripts', next)}
      newId={newId}
      played="scenario"
      // A faithful copy of one of the pack's own scripts is that script; anything else is taken as a copy.
      use={(script) => {
        const from = editionOf(script, pack.id, own);
        setScript(from ? { kind: 'edition', edition: from.id } : { kind: 'custom', raw: script.raw });
        close();
      }}
      frame={frame}
    />
  );
};

const Packs = ({ frame, close }: { frame: Frame; close: () => void }) => {
  const installed = useStore((s) => s.installed),
    inUse = useStore((s) => s.scenarios[s.currentId]?.pack ?? null),
    steps = useStore((s) => Object.keys(s.tree.nodes).length - 1);
  const library = useLibrary((s) => s.packs),
    setLibrary = useLibrary((s) => s.setPacks),
    sort = useLibrary((s) => s.sorts.packs),
    setSort = useLibrary((s) => s.setSort);
  const [carried, setCarried] = useState<Bundled[]>([]);
  useEffect(() => {
    let stale = false;
    void bundledPacks().then((packs) => stale || setCarried(packs));
    return () => {
      stale = true;
    };
  }, []);
  const rows = useMemo(
    () =>
      installed.map(
        (info): PackRow => ({
          id: info.id,
          name: titleOf(info),
          detail: says(info),
          createdAt: 0,
          updatedAt: 0,
        }),
      ),
    [installed],
  );
  // The site's packs that are not the ones kept: to add, a later build to update to, another printing to put in its place.
  const offered = carried.flatMap((pack): Offer[] => {
    const kept = installed.find((info) => info.id === pack.id),
      later = !!kept && isUpdate(kept, pack);
    if (kept && !later && (kept.variant ?? '') === (pack.variant ?? '')) return [];
    return [
      {
        key: pack.file,
        name: pack.name,
        detail: says(pack),
        says: later ? 'The site has a later build' : 'Comes with the site',
        act: later ? 'Update' : kept ? 'Replace with this' : 'Add',
        primary: !kept || later,
      },
    ];
  });
  return (
    <PacksTab
      packs={rows}
      currentId={inUse}
      library={library}
      setLibrary={setLibrary}
      sort={sort}
      setSort={(next) => setSort('packs', next)}
      newId={newId}
      useLabel={steps > 0 ? 'New scenario with it' : 'Use for this scenario'}
      use={(id) => {
        void useStore.getState().playWith(id).then(close);
      }}
      remove={(ids) => ids.forEach((id) => void useStore.getState().removePack(id))}
      fileOf={storedPack}
      isPack={(raw) => !!raw && typeof raw === 'object' && (raw as { format?: unknown }).format === 'feynmann.rulepack'}
      keep={async (raw) => {
        const revived = revivePack(raw);
        if (!revived.ok) return null;
        await useStore.getState().install(revived.pack);
        return revived.pack.id;
      }}
      shape={{ format: 'feynmann.rulepacks', holds: 'packs' }}
      offered={offered}
      add={async (key) => {
        const pack = carried.find((one) => one.file === key),
          fetched = pack ? await fetchBundled(pack) : null;
        if (!fetched) return 'That rulepack could not be fetched.';
        await useStore.getState().install(fetched);
        return null;
      }}
      frame={frame}
    />
  );
};

const Themes = ({ frame }: { frame: Frame }) => {
  const s = useSettings(),
    pack = useStore((state) => state.pack);
  const library = useLibrary((state) => state.themes),
    setLibrary = useLibrary((state) => state.setThemes),
    sort = useLibrary((state) => state.sorts.themes),
    setSort = useLibrary((state) => state.setSort);
  const [editing, setEditing] = useState(false);
  const title = s.themes.find((theme) => theme.id === s.themeId)?.name ?? '';
  if (editing)
    return frame({
      footer: (
        <>
          <button data-action="themes" onClick={() => setEditing(false)}>
            ← Themes
          </button>
          <span className="spacer" />
          <span className="muted small">Applied as it is changed, and kept.</span>
        </>
      ),
      children: (
        <ThemeEditor
          custom={s.custom}
          title={title}
          onChange={s.setCustom}
          rename={s.renameTheme}
          groups={PARTS}
          pictures={false}
          name={(key) => {
            // A team colour is called by the types of the rulepack in use that wear it.
            const wearers = TONES.includes(key)
              ? pack.types.filter((type) => type.tone === key).map((type) => type.plural ?? type.label)
              : [];
            return wearers.length > 0 ? wearers.join(', ') : null;
          }}
        />
      ),
    });
  return (
    <ThemesTab
      kept={s}
      setKept={s.patchThemes}
      worn={s.theme === 'custom'}
      wear={() => s.setTheme('custom')}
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

const Open = () => {
  const tab = useLibrary((s) => s.tab),
    setTab = useLibrary((s) => s.setTab),
    setPane = useLayout((s) => s.setPane);
  const close = () => setPane(null);
  const frame =
    (tools?: ReactNode): Frame =>
    ({ footer, children }) => (
      <Modal
        head={
          <>
            <Tabs tabs={TABS} at={tab} set={setTab} />
            {tools && <span className="pane-head-tools">{tools}</span>}
          </>
        }
        label="Library"
        kind="scenario"
        size="wide"
        footer={footer}
        close={close}
      >
        {children}
      </Modal>
    );
  if (tab === 'scripts') return <Scripts frame={frame()} close={close} />;
  if (tab === 'packs') return <Packs frame={frame()} close={close} />;
  if (tab === 'themes') return <Themes frame={frame()} />;
  return (
    <ScenariosTab
      frame={frame(
        <button className="ghost" data-action="grimoire" onClick={() => setPane('import')}>
          From the grimoire…
        </button>,
      )}
    />
  );
};

export const Library = () => (useLayout((s) => s.pane === 'scenario') ? <Open /> : null);
