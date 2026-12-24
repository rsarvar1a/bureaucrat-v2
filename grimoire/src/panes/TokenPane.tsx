import { useMemo, useState } from 'react';
import { describe } from '@clocktower/characters';
import { CharacterGrid } from '../components/CharacterGrid';
import { AlignmentControl, Field, LifeControl } from '../components/Controls';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { Token } from '../components/Token';
import { addReminder, removeReminder, seatLabel, setCharacter } from '../game/reduce';
import { reminderChoices } from '../game/reminders';
import { groupByTeam, iconsOf, travellerChoices } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';

/** What a click on a token opens: the character on a seat, and the reminders beside it. */
export const TokenPane = ({ seatId }: { seatId: string }) => {
  const { game, script, lookup } = useTable();
  const index = game.seats.findIndex((seat) => seat.id === seatId);
  const seat = game.seats[index];
  const [picking, setPicking] = useState(!seat?.character);
  const [custom, setCustom] = useState('');

  const groups = useMemo(() => {
    const travellers = travellerChoices(script);
    const rest = script.characters.filter((c) => c.team !== 'traveler' && c.team !== 'fabled' && c.team !== 'loric');
    return groupByTeam([...rest, ...travellers]);
  }, [script]);
  const choices = useMemo(() => reminderChoices(game, script, lookup), [game, script, lookup]);

  if (!seat) return null;
  const character = lookup(seat.character);
  const info = character ? describe(character) : null;

  const addCustom = () => {
    const text = custom.trim();
    if (!text) return;
    apply((g) => addReminder(g, seat.id, { character: null, text }));
    setCustom('');
  };

  return (
    <Modal title={seatLabel(seat, index)} subtitle={character ? character.name : 'No character yet'} size="wide">
      {picking ? (
        <>
          <div className="row">
            <h3 className="grow">Choose a character</h3>
            {seat.character && (
              <button
                className="ghost"
                onClick={() => {
                  apply((g) => setCharacter(g, seat.id, null));
                  setPicking(false);
                }}
              >
                Take the token off
              </button>
            )}
            {seat.character && <button onClick={() => setPicking(false)}>Back</button>}
          </div>
          <CharacterGrid
            search
            groups={groups}
            picked={(c) => c.id === seat.character}
            onPick={(c) => {
              apply((g) => setCharacter(g, seat.id, c.id));
              setPicking(false);
            }}
          />
        </>
      ) : (
        <>
          <div className="token-head">
            <button className="seat-token" onClick={() => setPicking(true)} title="Change the character">
              <Token character={character} alignment={seat.alignment} size={128} empty="+" />
            </button>
            <div>
              <p className="ability">{info?.ability ?? 'This character has no ability text.'}</p>
              <button onClick={() => setPicking(true)}>Change character…</button>
            </div>
          </div>

          <Field label="Status">
            <LifeControl seat={seat} />
          </Field>
          <Field label="Alignment">
            <AlignmentControl seat={seat} />
          </Field>

          <h3>Reminders on this seat</h3>
          <div className="chips">
            {seat.reminders.map((reminder) => {
              const owner = lookup(reminder.character);
              return (
                <button
                  key={reminder.id}
                  className="chip"
                  data-on
                  onClick={() => apply((g) => removeReminder(g, seat.id, reminder.id))}
                  title="Remove"
                >
                  {owner && <Icon sources={iconsOf(owner, null)} />}
                  {reminder.text} <span aria-hidden="true">✕</span>
                </button>
              );
            })}
            {seat.reminders.length === 0 && <span className="muted">None.</span>}
          </div>

          <h3>Add a reminder</h3>
          <div className="chips">
            {choices.map((choice) => (
              <button
                key={`${choice.character.id}/${choice.text}`}
                className="chip"
                title={choice.character.name}
                onClick={() =>
                  apply((g) => addReminder(g, seat.id, { character: choice.character.id, text: choice.text }))
                }
              >
                <Icon sources={iconsOf(choice.character, null)} />
                {choice.text}
              </button>
            ))}
            {choices.length === 0 && <span className="muted">No character at the table has reminder tokens.</span>}
          </div>
          <form
            className="row"
            onSubmit={(event) => {
              event.preventDefault();
              addCustom();
            }}
          >
            <input
              className="grow"
              placeholder="A reminder of your own"
              maxLength={30}
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
            />
            <button disabled={!custom.trim()}>Add</button>
          </form>
        </>
      )}
    </Modal>
  );
};
