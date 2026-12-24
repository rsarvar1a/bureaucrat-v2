import { useMemo } from 'react';
import { CharacterGrid } from '../components/CharacterGrid';
import { Modal } from '../components/Modal';
import { toggleNpc } from '../game/reduce';
import { groupByTeam, npcChoices } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';

/** Mode 3: the Fabled and Loric in play. */
export const NpcsPane = () => {
  const { game, script } = useTable();
  const groups = useMemo(() => groupByTeam(npcChoices(script)), [script]);
  return (
    <Modal
      title="Fabled & Loric"
      subtitle={`${game.npcs.length} in play. They sit in the corner of the grimoire.`}
      size="wide"
    >
      <CharacterGrid
        groups={groups}
        picked={(character) => game.npcs.includes(character.id)}
        onPick={(character) => apply((g) => toggleNpc(g, character.id))}
      />
    </Modal>
  );
};
