import { PackGate as Gate, type GateNote } from '@shared/library/PackGate';
import { setPack } from '../game/reduce';
import { NO_PACK } from '../pack/blank';
import { packTitle } from '../pack/revive';
import type { Rulepack } from '../pack/types';
import { apply, useGame } from '../store/games';
import { usePackState } from '../store/hooks';
import { openLibrary } from '../store/library';
import { fetchBundled, keyInUse, usePacks } from '../store/packs';
import { importPack, keepPack, packDetail, playWith, useBundled } from './Rulepacks';

/**
 * What the page is while the game on the table has no rulepack to be drawn by: a new browser's
 * first game, which is of none yet; a game brought from elsewhere; or one from before there were
 * rulepacks. The greeter itself is the one both sites show (`shared/library/PackGate.tsx`); this
 * gives it the grimoire's packs. A pack added while the game waits for another is kept, and the
 * game left as it is: only a press on it makes the game a game of it.
 */
export const PackGate = () => {
  const game = useGame();
  const state = usePackState();
  const installed = usePacks((packs) => packs.installed);
  const using = usePacks((packs) => packs.using);
  const carried = useBundled();
  // A pack being read is there in a moment: say nothing until it is known to be missing.
  if (state !== 'missing') return <main className="grim" />;
  const needs = game.pack === NO_PACK ? null : game.pack;
  const lay = (pack: Rulepack): GateNote | null => {
    if (needs && pack.id !== needs)
      return { error: true, text: `${packTitle(pack)} has been added; this game needs “${needs}”.` };
    apply((g) => setPack(g, pack));
    return null;
  };
  const have = new Set(installed.map((info) => info.key));
  const offered = carried.filter((info) => !have.has(info.key));
  return (
    <Gate
      frame="grim gate"
      needs={needs ? { name: game.name, pack: needs } : null}
      kept={installed.map((info) => ({ key: info.key, title: packTitle(info), detail: packDetail(info) }))}
      current={keyInUse({ installed, using }, game.pack)}
      offered={offered.map((info) => ({ key: info.key, title: packTitle(info), detail: packDetail(info) }))}
      use={playWith}
      add={async (key) => {
        const info = offered.find((one) => one.key === key);
        const pack = info ? await fetchBundled(info) : null;
        if (!pack) return { error: true, text: `${info ? packTitle(info) : 'That rulepack'} could not be fetched.` };
        const note = await keepPack(pack);
        return lay(pack) ?? note;
      }}
      take={async (file) => {
        const { pack, note } = await importPack(await file.text());
        return (pack && lay(pack)) ?? note;
      }}
      beside={
        <button className="ghost" onClick={() => openLibrary('games')}>
          Library
        </button>
      }
    />
  );
};
