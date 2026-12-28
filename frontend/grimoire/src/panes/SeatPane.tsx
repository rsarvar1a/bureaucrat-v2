import { AlignmentControl, Field, LifeControl } from '../components/Controls';
import { isTouch } from '../store/screen';
import { Modal } from '../components/Modal';
import { removeSeat, renameSeat, seatLabel, setPronouns } from '../game/reduce';
import { apply, useGame } from '../store/games';
import { useUi } from '../store/ui';

/** What a click on a nameplate opens: the seat itself. Its token is the token pane's. */
export const SeatPane = ({ seatId }: { seatId: string }) => {
  const game = useGame();
  const { open, close } = useUi();
  const index = game.seats.findIndex((seat) => seat.id === seatId);
  const seat = game.seats[index];
  if (!seat) return null;

  return (
    <Modal
      title={seatLabel(seat, index)}
      footer={
        <>
          <button
            className="danger"
            onClick={() => {
              apply((g) => removeSeat(g, seat.id));
              close();
            }}
          >
            Remove seat
          </button>
          <span className="spacer" />
          <button onClick={() => open({ kind: 'token', seatId })}>Character…</button>
        </>
      }
    >
      <Field label="Name">
        <input
          // A finger came for alive or dead more often than for the name: no keyboard until it is asked for.
          autoFocus={!isTouch()}
          value={seat.name}
          placeholder={`Seat ${index + 1}`}
          onChange={(event) => apply((g) => renameSeat(g, seat.id, event.target.value))}
          onKeyDown={(event) => event.key === 'Enter' && close()}
        />
      </Field>
      <Field label="Pronouns">
        <input
          value={seat.pronouns}
          placeholder="Optional"
          onChange={(event) => apply((g) => setPronouns(g, seat.id, event.target.value))}
          onKeyDown={(event) => event.key === 'Enter' && close()}
        />
      </Field>
      <Field label="Status">
        <LifeControl seat={seat} />
      </Field>
      <Field label="Alignment">
        <AlignmentControl seat={seat} />
      </Field>
    </Modal>
  );
};
