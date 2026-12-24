import { useMemo } from 'react';
import { Modal } from '../components/Modal';
import { TokenBox } from '../components/TokenBox';
import { toggleNpc } from '../game/reduce';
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
      />
    </Modal>
  );
};
