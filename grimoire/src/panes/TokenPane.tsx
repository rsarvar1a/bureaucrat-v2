import { useMemo } from 'react';
import { Modal } from '../components/Modal';
import { AlignmentCycle, FOOTER, TokenBox } from '../components/TokenBox';
import { setAlignment, setCharacter } from '../game/reduce';
import { groupByTeam, travellerChoices } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';

/**
 * What a click on a token opens: the box of characters to put on the seat. The button under it is
 * the seat's alignment, set at once and shown on every token in the box.
 */
export const TokenPane = ({ seatId }: { seatId: string }) => {
  const { game, script } = useTable();
  const close = useUi((state) => state.close);
  const seat = game.seats.find((s) => s.id === seatId);

  const groups = useMemo(() => {
    const travellers = travellerChoices(script);
    const rest = script.characters.filter((c) => c.team !== 'traveler' && c.team !== 'fabled' && c.team !== 'loric');
    return groupByTeam([...rest, ...travellers]);
  }, [script]);

  if (!seat) return null;

  const pick = (character: string | null) => {
    apply((g) => setCharacter(g, seat.id, character));
    close();
  };

  return (
    <Modal
      footer={
        <>
          <span className="spacer" />
          <AlignmentCycle
            value={seat.alignment}
            onChange={(alignment) => apply((g) => setAlignment(g, seat.id, alignment))}
          />
        </>
      }
    >
      <TokenBox
        groups={groups}
        alignment={seat.alignment}
        reserve={FOOTER}
        picked={(c) => c.id === seat.character}
        onPick={(c) => pick(c.id)}
        none={seat.character ? { label: 'No character', onPick: () => pick(null) } : undefined}
      />
    </Modal>
  );
};
