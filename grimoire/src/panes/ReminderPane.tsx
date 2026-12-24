import { useMemo, useState } from 'react';
import { Segmented } from '../components/Controls';
import { Modal } from '../components/Modal';
import { ReminderToken } from '../components/ReminderToken';
import { addReminder, editReminder } from '../game/reduce';
import { reminderChoices, type ReminderChoice } from '../game/reminders';
import { onTable, tableOf } from '../game/reveal';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';

const SIZE = 84;
const MAX_TEXT = 60;

/** The words of a custom reminder: a new one, or one being rewritten. */
const Custom = ({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (text: string) => void;
  onCancel?: () => void;
}) => {
  const [text, setText] = useState(initial);
  const clean = text.trim();
  return (
    <form
      className="custom-reminder"
      onSubmit={(event) => {
        event.preventDefault();
        if (clean) onSave(clean);
      }}
    >
      <ReminderToken character={null} text={clean || 'Custom…'} size={SIZE * 1.3} />
      <div className="grow">
        <input
          autoFocus
          className="wide"
          placeholder="What the reminder says"
          maxLength={MAX_TEXT}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="row">
          <button className="primary" disabled={!clean}>
            {initial ? 'Save' : 'Add'}
          </button>
          {onCancel && (
            <button type="button" className="ghost" onClick={onCancel}>
              Back
            </button>
          )}
        </div>
      </div>
    </form>
  );
};

/**
 * The reminder menu for a seat: a box of tokens with no title. Two boxes: the tokens of the characters at the table and the
 * global ones, then those of the script's other characters; Custom… ends each. Opened on a custom
 * reminder already placed, it is that reminder's words to rewrite.
 */
export const ReminderPane = ({ seatId, reminderId }: { seatId: string; reminderId?: string }) => {
  // In the reveal the seat, its reminders and the characters at the table are the reveal's own.
  const { game: real, pack, script, lookup } = useTable();
  const game = useMemo(() => tableOf(real), [real]);
  const close = useUi((state) => state.close);
  const [box, setBox] = useState<'table' | 'other'>('table');
  const [writing, setWriting] = useState(false);
  const choices = useMemo(() => reminderChoices(game, pack, script, lookup), [game, pack, script, lookup]);

  const seat = game.seats.find((s) => s.id === seatId);
  if (!seat) return null;

  const editing = reminderId ? seat.reminders.find((r) => r.id === reminderId && r.character === null) : undefined;
  if (reminderId) {
    if (!editing) return null;
    return (
      <Modal>
        <Custom
          initial={editing.text}
          onSave={(text) => {
            apply(onTable((g) => editReminder(g, seat.id, editing.id, text)));
            close();
          }}
        />
      </Modal>
    );
  }

  const place = (choice: ReminderChoice | string) => {
    apply(
      onTable((g) =>
        addReminder(
          g,
          seat.id,
          typeof choice === 'string'
            ? { character: null, text: choice }
            : { character: choice.character.id, text: choice.text },
        ),
      ),
    );
    close();
  };

  return (
    <Modal size="wide">
      {writing ? (
        <Custom initial="" onSave={place} onCancel={() => setWriting(false)} />
      ) : (
        <>
          <Segmented
            label="Which tokens"
            value={box}
            onChange={setBox}
            options={[
              { value: 'table', label: 'Reminder tokens' },
              { value: 'other', label: 'Other tokens' },
            ]}
          />
          <div className="reminder-box">
            {choices[box].map((choice) => (
              <button
                key={`${choice.character.id}/${choice.text}`}
                className="seat-token"
                title={`${choice.character.name}: ${choice.text}`}
                onClick={() => place(choice)}
              >
                <ReminderToken character={choice.character} text={choice.text} size={SIZE} />
              </button>
            ))}
            <button className="seat-token custom" title="A reminder in your own words" onClick={() => setWriting(true)}>
              <ReminderToken character={null} text="Custom…" size={SIZE} />
            </button>
          </div>
        </>
      )}
    </Modal>
  );
};
