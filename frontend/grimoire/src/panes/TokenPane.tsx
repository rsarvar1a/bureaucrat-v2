import { useMemo, useState } from 'react';
import { Segmented } from '../components/Controls';
import { Modal } from '../components/Modal';
import { AlignmentCycle, FOOTER, TokenBox } from '../components/TokenBox';
import { setAlignment, setCharacter } from '../game/reduce';
import { flip, isFaceUp, onTable, revealing, tableOf } from '../game/reveal';
import { groupByTeam, holdsSeat, otherSeated } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';

/**
 * What a click on a token opens: the box of characters to put on the seat. The button under it is
 * the seat's alignment, set at once and shown on every token in the box. The box is the script's
 * own characters that hold a seat; the rulepack's `seated` ones it leaves out are a second box.
 * In the reveal it is the reveal's token that changes, and a second button turns it over.
 */
const TABS = 46;

export const TokenPane = ({ seatId }: { seatId: string }) => {
  const { game, pack, script } = useTable();
  const close = useUi((state) => state.close);
  const reveal = revealing(game);
  const seat = tableOf(game).seats.find((s) => s.id === seatId);

  const own = useMemo(
    () =>
      groupByTeam(
        pack,
        script.characters.filter((c) => holdsSeat(pack, c)),
      ),
    [pack, script],
  );
  const others = useMemo(() => groupByTeam(pack, otherSeated(pack, script)), [pack, script]);
  const offScript = others.some((group) => group.characters.some((c) => c.id === seat?.character));
  // A seat already holding one of the others opens on them.
  const [box, setBox] = useState<'script' | 'other'>(offScript ? 'other' : 'script');
  const tabbed = others.length > 0;

  if (!seat) return null;

  const pick = (character: string | null) => {
    apply(onTable((g) => setCharacter(g, seat.id, character)));
    close();
  };

  return (
    <Modal
      footer={
        <>
          <span className="spacer" />
          {reveal && (
            <button
              className="ghost"
              onClick={() => {
                apply((g) => flip(g, seat.id));
                close();
              }}
            >
              {isFaceUp(game, seat.id) ? 'Face down' : 'Face up'}
            </button>
          )}
          <AlignmentCycle
            value={seat.alignment}
            onChange={(alignment) => apply(onTable((g) => setAlignment(g, seat.id, alignment)))}
          />
        </>
      }
    >
      {tabbed && (
        <Segmented
          label="Which characters"
          value={box}
          onChange={setBox}
          options={[
            { value: 'script', label: 'Script' },
            { value: 'other', label: 'Other characters' },
          ]}
        />
      )}
      <TokenBox
        groups={box === 'other' ? others : own}
        alignment={seat.alignment}
        reserve={FOOTER + (tabbed ? TABS : 0)}
        picked={(c) => c.id === seat.character}
        onPick={(c) => pick(c.id)}
        none={seat.character ? { label: 'No character', onPick: () => pick(null) } : undefined}
      />
    </Modal>
  );
};
