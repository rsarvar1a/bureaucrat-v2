import { useMemo } from 'react';
import { CharacterGrid } from '../components/CharacterGrid';
import { Modal } from '../components/Modal';
import { setBluff } from '../game/reduce';
import { groupByTeam } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';

/** One of the three demon bluffs: a good character on the script that nobody holds. */
export const BluffPane = ({ index }: { index: number }) => {
  const { game, script } = useTable();
  const close = useUi((state) => state.close);
  const groups = useMemo(() => {
    const taken = new Set([
      ...game.seats.map((seat) => seat.character),
      ...game.bluffs.filter((_, slot) => slot !== index),
    ]);
    return groupByTeam(
      script.characters.filter((c) => (c.team === 'townsfolk' || c.team === 'outsider') && !taken.has(c.id)),
    );
  }, [game.seats, game.bluffs, script, index]);

  const pick = (id: string | null) => {
    apply((g) => setBluff(g, index, id));
    close();
  };

  return (
    <Modal
      title={`Demon bluff ${index + 1}`}
      subtitle="Good characters on the script that are not in play."
      size="wide"
      footer={
        <button className="ghost" disabled={!game.bluffs[index]} onClick={() => pick(null)}>
          Clear this bluff
        </button>
      }
    >
      <CharacterGrid groups={groups} picked={(c) => c.id === game.bluffs[index]} onPick={(c) => pick(c.id)} />
    </Modal>
  );
};
