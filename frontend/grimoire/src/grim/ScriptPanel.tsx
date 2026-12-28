import { useMemo } from 'react';
import { CharacterSheet, NightSheet, type SheetProps, type Table } from '@shared/sheet/Sheet';
import { Kbd, Segmented } from '../components/Controls';
import { marks, teamStyle } from '../components/paint';
import { hasNight, heldIds } from '../game/night';
import { seatLabel, setNight } from '../game/reduce';
import type { Night } from '../game/types';
import { alignmentOf, iconsOf } from '../pack/rules';
import { apply } from '../store/games';
import { useKey, usePack, useTable } from '../store/hooks';
import { useSettings } from '../store/settings';
import { FloatingPanel } from './FloatingPanel';

/**
 * What the shared sheet is drawn from here: this table's script, the rulepack's pictures and
 * colours, and who holds what. Who holds what is the Storyteller's to know: with the grimoire
 * hidden there is no table to mark, so nothing is dimmed and nobody is named.
 */
const useSheet = (): SheetProps => {
  const { game, pack, script, lookup } = useTable();
  const table = useMemo<Table | null>(
    () =>
      game.grimShown
        ? {
            held: heldIds(game),
            seated: (id) =>
              game.seats
                .map((seat, index) => ({ seat, index }))
                .filter(({ seat }) => seat.character === id)
                .map(({ seat, index }) => ({ key: seat.id, label: seatLabel(seat, index), dead: seat.dead })),
          }
        : null,
    [game],
  );
  return useMemo(
    () => ({
      pack,
      script,
      lookup,
      table,
      pictures: (character) => iconsOf(pack, character, alignmentOf(pack, character, null)),
      teamStyle: (team) => teamStyle(pack, team),
      marks: (character) => marks(pack, character),
    }),
    [pack, script, lookup, table],
  );
};

const Characters = () => <CharacterSheet {...useSheet()} />;
const NightTab = ({ night }: { night: Night }) => <NightSheet {...useSheet()} night={night} />;

type Tab = 'characters' | Night;

/** A tab's name with the key that opens it. */
const tabLabel = (name: string, key: string) => (
  <>
    {name} <Kbd>{key}</Kbd>
  </>
);

/**
 * The right panel: the loaded script as three tabs. The two night tabs are one setting and the
 * game's own `night`, so the tab that is open is always the night the tokens are numbered for.
 * Where there is no night to speak of, it is the characters alone.
 */
export const ScriptPanel = () => {
  const { game, script } = useTable();
  const pack = usePack();
  const scriptTab = useSettings((state) => state.scriptTab);
  const set = useSettings((state) => state.set);
  const nights = hasNight(pack, script);
  const tab: Tab = scriptTab === 'characters' || !nights ? 'characters' : game.night;

  const keys = { characters: useKey('sheet.characters'), first: useKey('sheet.first'), other: useKey('sheet.other') };

  const choose = (next: Tab) => {
    set({ scriptTab: next === 'characters' ? 'characters' : 'night' });
    if (next !== 'characters') apply((g) => setNight(g, next), false);
  };

  return (
    <FloatingPanel
      id="right"
      side="right"
      title={script.name ?? 'Custom script'}
      label="Script"
      bar={
        nights ? (
          <div className="panel-tabs">
            <Segmented
              label="Script sheet"
              value={tab}
              onChange={choose}
              options={[
                { value: 'characters', label: tabLabel('Characters', keys.characters) },
                { value: 'first', label: tabLabel('First night', keys.first) },
                { value: 'other', label: tabLabel('Other nights', keys.other) },
              ]}
            />
          </div>
        ) : undefined
      }
    >
      {tab === 'characters' ? <Characters /> : <NightTab night={tab} />}
    </FloatingPanel>
  );
};
