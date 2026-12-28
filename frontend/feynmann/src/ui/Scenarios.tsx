// Every scenario kept in this browser, in folders, as files are kept on a disk: the first tab of the
// library (`ui/Library.tsx`), which is the pane the grimoire keeps its games in
// (`shared/library/Files.tsx`) given Feynmann's scenarios and how one is written to a file and read from one. A file is the whole of a scenario: every variation, where the cursor
// was, the script it is on; and, if asked, the rulepack it is played with.

import { useCallback, useMemo } from 'react';
import { Files, type Export, type FilesProps } from '@shared/library/Files';
import { bundleOf, bundleOfItems, filesOfBundle } from '@shared/library/library';
import { saveFile, type Kind } from '@shared/library/save';
import { useLayout } from '../layout/store';
import { revivePack, type Rulepack } from '../pack/types';
import { storedPack } from '../packs';
import { carriedPacks, endsOf, folderFile, scenarioFile, scriptLabel, stepsOf, type Scenario } from '../scenario';
import { useSettings } from '../settings/store';
import { useStore } from '../store';

const KIND: Kind = { description: 'Feynmann scenarios', type: 'application/json', extension: '.json' };
const save = (name: string, make: () => Promise<unknown>) =>
  saveFile((name.replace(/[^\w.-]+/g, '_') || 'scenarios') + '.feynmann.json', KIND, async () =>
    JSON.stringify(await make()),
  );

const WORDS = {
  all: 'Scenarios',
  one: 'scenario',
  updated: 'By last opened',
};
const plural = (count: number, one: string) => count + ' ' + one + (count === 1 ? '' : 's');
const when = (time: number) =>
  new Date(time).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const ScenarioIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 5v14M6 8h6a3 3 0 0 1 3 3v1M6 16h9a3 3 0 0 0 3-3v-1" />
    <circle cx="6" cy="5" r="1.6" />
    <circle cx="6" cy="19" r="1.6" />
  </svg>
);

export const ScenariosTab = ({ frame }: { frame: FilesProps<Scenario>['frame'] }) => {
  const store = useStore(),
    { scenarios, library, currentId, installed } = store;
  const setPane = useLayout((s) => s.setPane);
  const sort = useSettings((s) => s.scenariosSort),
    setSort = useSettings((s) => s.setSort),
    carryPack = useSettings((s) => s.carryPack),
    setCarryPack = useSettings((s) => s.setCarryPack);

  const infoOf = useMemo(() => {
    const packs = new Map(installed.map((info) => [info.id, info]));
    return (scenario: Scenario) => packs.get(scenario.pack);
  }, [installed]);
  const detailOf = useCallback(
    (scenario: Scenario) =>
      [
        infoOf(scenario)?.name ?? (scenario.pack ? 'rulepack "' + scenario.pack + '" (not here)' : 'no rulepack'),
        scriptLabel(scenario, infoOf(scenario)),
        plural(stepsOf(scenario), 'step') + (endsOf(scenario) > 1 ? ' in ' + endsOf(scenario) + ' variations' : ''),
        when(scenario.updatedAt),
      ].join(' · '),
    [infoOf],
  );
  const textOf = useCallback(
    (scenario: Scenario) => (infoOf(scenario)?.name ?? '') + '\n' + scriptLabel(scenario, infoOf(scenario)),
    [infoOf],
  );

  const exportOut = (what: Export) => {
    // If asked, the rulepacks they are played with go too, so the file opens anywhere.
    const carried = async (of: Scenario[]) => {
      if (!carryPack) return {};
      const packs: Rulepack[] = [];
      for (const id of new Set(of.map((scenario) => scenario.pack))) {
        const pack = id ? await storedPack(id) : null;
        if (pack) packs.push(pack);
      }
      return { packs };
    };
    if ('file' in what) {
      const scenario = scenarios[what.file];
      if (scenario)
        void save(scenario.name, async () => ({ ...scenarioFile(scenario), ...(await carried([scenario])) }));
      return;
    }
    const bundle =
      'items' in what
        ? bundleOfItems(library, scenarios, what.items, what.name)
        : bundleOf(library, scenarios, what.folder, what.name);
    void save(what.name, async () => ({ ...folderFile(bundle), ...(await carried(filesOfBundle(bundle))) }));
  };

  const importIn = async (files: File[], to: string | null) => {
    let came = 0,
      failed = 0;
    for (const file of files) {
      let count: number | null = null;
      try {
        const raw: unknown = JSON.parse(await file.text());
        // A rulepack that came with them is kept, unless one of its id is here already.
        for (const given of carriedPacks(raw)) {
          const revived = revivePack(given);
          if (revived.ok) await store.install(revived.pack, true);
        }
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
      files={scenarios}
      library={library}
      currentId={currentId}
      sort={sort}
      setSort={setSort}
      detailOf={detailOf}
      textOf={textOf}
      icon={<ScenarioIcon />}
      create={store.create}
      open={(id) => {
        store.open(id);
        setPane(null);
      }}
      rename={store.rename}
      addFolder={(parent) => {
        const id = store.addFolder(parent);
        return { id, name: useStore.getState().library.folders[id]?.name ?? '' };
      }}
      renameFolder={store.renameFolder}
      move={store.moveItems}
      reorder={store.reorder}
      lockOrder={store.lockOrder}
      copy={store.copy}
      remove={store.removeItems}
      exportOut={exportOut}
      importIn={importIn}
      carry={{
        on: carryPack,
        set: setCarryPack,
        label: 'with rulepack',
        title: 'An exported file then opens in a browser that does not have the rulepack. It is much larger.',
      }}
      frame={frame}
    />
  );
};
