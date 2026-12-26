import { useMemo } from 'react';
import { Modal } from '../components/Modal';
import { TokenBox } from '../components/TokenBox';
import { clearNpcs, toggleNpc } from '../game/reduce';
import { groupByTeam, npcChoices } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';

/** Mode 3: the extras in play, the characters that hold no seat. */
export const NpcsPane = () => {
  const { game, pack, script } = useTable();
  const groups = useMemo(() => groupByTeam(pack, npcChoices(pack, script)), [pack, script]);
  return (
    <Modal>
      <TokenBox
        groups={groups}
        picked={(character) => game.npcs.includes(character.id)}
        onPick={(character) => apply((g) => toggleNpc(g, character.id))}
        // Every extra the game holds goes, whether or not this script still offers it: one set by an
        // older script has no token here to press.
        onClear={game.npcs.length ? () => apply(clearNpcs) : null}
      />
    </Modal>
  );
};
