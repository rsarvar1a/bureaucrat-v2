import { useMemo } from 'react';
import { Modal } from '../components/Modal';
import { TokenBox } from '../components/TokenBox';
import { bluffsOf, clearBluffs, toggleBluff } from '../game/reduce';
import { groupByTeam } from '../game/script';
import { apply, currentGame } from '../store/games';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';

/**
 * The bluff tray, chosen together: characters on the script, of the types the rulepack says, that
 * nobody holds. A press makes one a bluff or stops it being one, and the box shuts itself when a
 * press fills the last place. `index` is the place it was opened on, which the first press fills,
 * or replaces if every place is taken.
 */
export const BluffPane = ({ index }: { index: number }) => {
  const { game, pack, script } = useTable();
  const close = useUi((state) => state.close);
  const tray = pack.trays?.bluffs;
  const groups = useMemo(() => {
    const held = new Set(game.seats.map((seat) => seat.character));
    const types = new Set(tray?.types ?? []);
    return groupByTeam(
      pack,
      script.characters.filter((c) => types.has(c.team) && !held.has(c.id)),
    );
  }, [game.seats, pack, script, tray]);
  if (!tray) return null;

  return (
    <Modal>
      <TokenBox
        groups={groups}
        picked={(c) => game.bluffs.includes(c.id)}
        onPick={(c) => {
          const adding = !game.bluffs.includes(c.id);
          apply((g) => toggleBluff(g, c.id, index, tray.count));
          if (adding && bluffsOf(currentGame(), tray.count).every(Boolean)) close();
        }}
        // A bluff since given to a seat is no longer in the box to be pressed: this takes it back too.
        onClear={game.bluffs.some(Boolean) ? () => apply(clearBluffs) : null}
      />
    </Modal>
  );
};
