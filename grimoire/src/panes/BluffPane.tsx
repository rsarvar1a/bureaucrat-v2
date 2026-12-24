import { useMemo } from 'react';
import { Modal } from '../components/Modal';
import { TokenBox } from '../components/TokenBox';
import { toggleBluff } from '../game/reduce';
import { groupByTeam } from '../game/script';
import { apply, currentGame } from '../store/games';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';

/**
 * The three demon bluffs, chosen together: good characters on the script that nobody holds. A press
 * makes one a bluff or stops it being one, and the box shuts itself when a press fills the third
 * place. `index` is the place it was opened on, which the first press fills, or replaces if all
 * three are taken.
 */
export const BluffPane = ({ index }: { index: number }) => {
  const { game, script } = useTable();
  const close = useUi((state) => state.close);
  const groups = useMemo(() => {
    const held = new Set(game.seats.map((seat) => seat.character));
    return groupByTeam(
      script.characters.filter((c) => (c.team === 'townsfolk' || c.team === 'outsider') && !held.has(c.id)),
    );
  }, [game.seats, script]);

  return (
    <Modal>
      <TokenBox
        groups={groups}
        picked={(c) => game.bluffs.includes(c.id)}
        onPick={(c) => {
          const adding = !game.bluffs.includes(c.id);
          apply((g) => toggleBluff(g, c.id, index));
          if (adding && currentGame().bluffs.every(Boolean)) close();
        }}
      />
    </Modal>
  );
};
