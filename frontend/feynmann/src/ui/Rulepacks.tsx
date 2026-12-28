// What a browser with no rulepack is shown in place of the table, and what a scenario shows when the
// pack it is played with is not here (the greeter the grimoire shows too), and the toolbar's word that
// the site has a later build. Keeping house among rulepacks is the library's Rulepacks tab (`ui/Library.tsx`).

import { useEffect, useState } from 'react';
import { PackGate, type GateNote } from '@shared/library/PackGate';
import { openLibrary } from '../library/store';
import { isUpdate, revivePack, NO_PACK, type PackInfo, type Rulepack } from '../pack/types';
import { bundledPacks, fetchBundled, type Bundled } from '../packs';
import { useStore } from '../store';

export const says = (info: PackInfo) =>
  (info.variant ? info.variant + ' · ' : '') +
  info.characters +
  ' characters' +
  (info.description ? '. ' + info.description : '');

/** What a pack is called where there may be two printings of it. */
export const titleOf = (pack: { name: string; variant?: string }) =>
  pack.variant ? `${pack.name} (${pack.variant})` : pack.name;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const detailOf = (info: PackInfo) =>
  [info.author, plural(info.characters, 'character'), plural(info.scripts.length, 'script')]
    .filter(Boolean)
    .join(' · ');

const useCarried = (): Bundled[] => {
  const [carried, setCarried] = useState<Bundled[]>([]);
  useEffect(() => {
    let stale = false;
    void bundledPacks().then((packs) => stale || setCarried(packs));
    return () => {
      stale = true;
    };
  }, []);
  return carried;
};

/** In the toolbar, when the site has a later build of the rulepack the open scenario is played with. */
export const UpdateHint = () => {
  const kept = useStore((s) => s.installed.find((info) => info.id === s.pack.id));
  const offered = useCarried();
  if (!kept || !offered.some((pack) => isUpdate(kept, pack))) return null;
  return (
    <button
      className="ghost small"
      data-action="pack-update"
      title="The site has a later build of this rulepack than the one this browser keeps."
      onClick={() => openLibrary('packs')}
    >
      Rulepack update
    </button>
  );
};

/**
 * In place of the table, while the open scenario has no rulepack to be drawn with: the greeter both
 * sites show (`shared/library/PackGate.tsx`), given Feynmann's packs. A pack added while the
 * scenario waits for another is kept, and the scenario left as it is.
 */
export const NoPack = () => {
  const state = useStore((s) => s.packState),
    wanted = useStore((s) => s.scenarios[s.currentId]?.pack ?? NO_PACK),
    name = useStore((s) => s.scenarios[s.currentId]?.name ?? ''),
    installed = useStore((s) => s.installed);
  const carried = useCarried();
  if (state === 'reading') return <main className="gate" />;
  const needs = state === 'missing' ? wanted : null;
  const offered = carried.filter(
    (pack) => !installed.some((info) => info.id === pack.id && (info.variant ?? '') === (pack.variant ?? '')),
  );
  // Kept, it is the open scenario's if the scenario was waiting for it or for none.
  const keep = async (pack: Rulepack): Promise<GateNote> => {
    await useStore.getState().install(pack);
    return needs && pack.id !== needs
      ? { error: true, text: `${titleOf(pack)} has been added; this game needs “${needs}”.` }
      : { error: false, text: `Added ${titleOf(pack)}.` };
  };
  return (
    <PackGate
      needs={needs ? { name, pack: needs } : null}
      kept={installed.map((info) => ({ key: info.id, title: titleOf(info), detail: detailOf(info) }))}
      current={null}
      offered={offered.map((pack) => ({ key: pack.file, title: titleOf(pack), detail: detailOf(pack) }))}
      use={(id) => useStore.getState().playWith(id)}
      add={async (key) => {
        const pack = offered.find((one) => one.file === key),
          fetched = pack ? await fetchBundled(pack) : null;
        if (!fetched) return { error: true, text: `${pack ? titleOf(pack) : 'That rulepack'} could not be fetched.` };
        return keep(fetched);
      }}
      take={async (file) => {
        let raw: unknown;
        try {
          raw = JSON.parse(await file.text());
        } catch {
          return { error: true, text: 'That is not JSON. A rulepack is a .json file.' };
        }
        const revived = revivePack(raw);
        return revived.ok ? keep(revived.pack) : { error: true, text: revived.reason };
      }}
      beside={
        <button className="ghost" onClick={() => openLibrary('scenarios')}>
          Library
        </button>
      }
    />
  );
};
