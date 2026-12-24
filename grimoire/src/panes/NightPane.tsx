import { Fragment, useMemo } from 'react';
import { Segmented } from '../components/Controls';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { heldIds, nightSheet } from '../game/night';
import { seatLabel, setNight } from '../game/reduce';
import { alignmentOf, iconsOf } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useSettings } from '../store/settings';

/** A reminder with its `*EMPHASIS*` drawn as such. */
const Reminder = ({ text }: { text: string }) => (
  <>
    {text
      .split('*')
      .map((part, index) =>
        index % 2 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>,
      )}
  </>
);

/** The night sheet: who wakes, in order, and what the Storyteller does for each. */
export const NightPane = () => {
  const { game, script, lookup } = useTable();
  const scope = useSettings((state) => state.nightScope);
  const set = useSettings((state) => state.set);
  const held = useMemo(() => heldIds(game), [game]);
  const sheet = useMemo(
    () => nightSheet(script, game.night, held, lookup, scope === 'inplay'),
    [script, game.night, held, lookup, scope],
  );

  return (
    <Modal title="Night order" size="wide">
      <div className="row">
        <Segmented
          label="Which night"
          value={game.night}
          onChange={(night) => apply((g) => setNight(g, night))}
          options={[
            { value: 'first', label: 'First night' },
            { value: 'other', label: 'Other nights' },
          ]}
        />
        <Segmented
          label="Which characters"
          value={scope}
          onChange={(nightScope) => set({ nightScope })}
          options={[
            { value: 'inplay', label: 'At the table' },
            { value: 'all', label: 'Whole script' },
          ]}
        />
      </div>
      {!sheet.ok ? (
        <p className="error">{sheet.reason}</p>
      ) : (
        <ol className="night-list">
          {sheet.entries.map((entry) => {
            const character = entry.marker ? null : lookup(entry.id);
            const seats = game.seats
              .map((seat, index) => ({ seat, index }))
              .filter(({ seat }) => seat.character === entry.id);
            return (
              <li
                key={entry.id}
                data-marker={entry.marker || undefined}
                data-absent={(!entry.marker && !held.includes(entry.id)) || undefined}
              >
                <span className="night-icon">
                  {character ? (
                    <Icon sources={iconsOf(character, alignmentOf(character, null))} />
                  ) : entry.emote ? (
                    <Icon sources={[entry.emote]} />
                  ) : null}
                </span>
                <div>
                  <strong>{entry.name}</strong>
                  {seats.map(({ seat, index }) => (
                    <span key={seat.id} className="who" data-dead={seat.dead || undefined}>
                      {seatLabel(seat, index)}
                    </span>
                  ))}
                  <p>
                    <Reminder text={entry.reminder} />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
};
