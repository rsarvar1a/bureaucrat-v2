import { AlignmentControl, Field, LifeControl } from '../components/Controls';
import { Modal } from '../components/Modal';
import { moveSeat, removeSeat, renameSeat, seatLabel, setPronouns } from '../game/reduce';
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
      subtitle={`Seat ${index + 1} of ${game.seats.length}`}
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
          <button onClick={() => open({ kind: 'token', seatId })}>Token &amp; reminders…</button>
        </>
      }
    >
      <Field label="Name">
        <input
          autoFocus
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
      <Field label="Position">
        <div className="row">
          <button disabled={index === 0} onClick={() => apply((g) => moveSeat(g, seat.id, index - 1))}>
            ← Anticlockwise
          </button>
          <button
            disabled={index === game.seats.length - 1}
            onClick={() => apply((g) => moveSeat(g, seat.id, index + 1))}
          >
            Clockwise →
          </button>
        </div>
      </Field>
    </Modal>
  );
};
