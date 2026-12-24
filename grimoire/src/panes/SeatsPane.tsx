import { useState } from 'react';
import { Modal } from '../components/Modal';
import { addSeat, addSeats, clearTable, MAX_SEATS, moveSeat, removeSeat, renameSeat, seatLabel } from '../game/reduce';
import { apply, useGame } from '../store/games';

/** Mode 1: who sits where. Seats are also dragged on the grimoire itself; this is the list of them. */
export const SeatsPane = () => {
  const game = useGame();
  const [names, setNames] = useState('');
  const [confirming, setConfirming] = useState(false);
  const full = game.seats.length >= MAX_SEATS;
  const pasted = names
    .split(/[\n,]/)
    .map((name) => name.trim())
    .filter(Boolean);

  return (
    <Modal
      title="Seats"
      subtitle={`${game.seats.length} at the table, clockwise from the top. Drag a seat on the grimoire to move it, or onto another to swap them.`}
      footer={
        <>
          <button
            className={confirming ? 'danger' : 'ghost'}
            disabled={game.seats.length === 0}
            onClick={() => {
              if (confirming) apply(clearTable);
              setConfirming(!confirming);
            }}
            onBlur={() => setConfirming(false)}
            title="Takes every token, reminder and shroud off the table and keeps the seats"
          >
            {confirming ? 'Clear every token and reminder?' : 'Clear the table'}
          </button>
          <span className="spacer" />
          <button className="primary" disabled={full} onClick={() => apply((g) => addSeat(g))}>
            Add a seat
          </button>
        </>
      }
    >
      <ol className="seat-list">
        {game.seats.map((seat, index) => (
          <li key={seat.id}>
            <span className="index">{index + 1}</span>
            <input
              value={seat.name}
              placeholder={seatLabel(seat, index)}
              aria-label={`Name of seat ${index + 1}`}
              onChange={(event) => apply((g) => renameSeat(g, seat.id, event.target.value))}
            />
            <button
              className="ghost"
              disabled={index === 0}
              onClick={() => apply((g) => moveSeat(g, seat.id, index - 1))}
              aria-label="Move earlier"
            >
              ↑
            </button>
            <button
              className="ghost"
              disabled={index === game.seats.length - 1}
              onClick={() => apply((g) => moveSeat(g, seat.id, index + 1))}
              aria-label="Move later"
            >
              ↓
            </button>
            <button className="ghost" onClick={() => apply((g) => removeSeat(g, seat.id))} aria-label="Remove seat">
              ✕
            </button>
          </li>
        ))}
      </ol>
      {game.seats.length === 0 && <p className="muted">Nobody is seated yet.</p>}

      <h3>Add several</h3>
      <textarea
        rows={3}
        placeholder="Names, one to a line or separated by commas"
        value={names}
        onChange={(event) => setNames(event.target.value)}
      />
      <div className="row">
        <button
          disabled={pasted.length === 0 || full}
          onClick={() => {
            apply((g) => addSeats(g, pasted));
            setNames('');
          }}
        >
          Add {pasted.length || ''} {pasted.length === 1 ? 'seat' : 'seats'}
        </button>
        {[5, 7, 10, 12].map((count) => (
          <button
            key={count}
            className="ghost"
            disabled={game.seats.length >= count}
            onClick={() =>
              apply((g) =>
                addSeats(
                  g,
                  Array.from({ length: count - g.seats.length }, () => ''),
                ),
              )
            }
          >
            Fill to {count}
          </button>
        ))}
      </div>
    </Modal>
  );
};
