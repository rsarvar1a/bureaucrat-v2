// The night orders of the script, as a panel of their own so one can stay beside the character sheet
// or the timeline. It follows the clock (the first night's until that night has passed) until told
// which to show. While it shows the night the clock is on, the entries someone at the table has are
// listed first as the engine steps them: a call, or only a reminder of a trigger, with the place the
// night asks for next marked.

import { useState } from 'react';
import { NightSheet } from '@shared/sheet/Sheet';
import { nightOrder, type Night } from '@shared/sheet/night';
import { nightOf, sheetOf } from '../engine/sheet';
import { characterOf } from '../pack/types';
import { useStore } from '../store';
import { Art } from './Art';
import { Segmented } from './Controls';
import { useSheet } from './Script';

export const NightOrder = () => {
  const { pack, script, world, sheet, nights } = useSheet();
  const [picked, setPicked] = useState<Night | null>(null),
    select = useStore((s) => s.select);
  const { phase, n } = world.clock,
    byClock: Night = phase === 'setup' || (phase === 'night' && n <= 1) ? 'first' : 'other',
    night = picked ?? byClock;
  // The script's own order where it has one, else the pack's.
  const order = nightOrder(pack, script, night),
    tonight =
      night === byClock
        ? sheetOf(world, pack, order.ok ? order.entries.filter((e) => !e.marker).map((e) => e.id) : undefined)
        : [];
  return (
    <div className="script night-order">
      <div className="script-head">
        <Segmented<Night>
          label="Which night"
          value={night}
          onChange={setPicked}
          options={[
            { value: 'first', label: 'First night' },
            { value: 'other', label: 'Other nights' },
          ]}
        />
      </div>
      <div className="script-body">
        {tonight.length > 0 && (
          <section className="tonight" data-role="tonight">
            <h4>
              {phase === 'night' ? 'Tonight' : 'The night to come'} (night {nightOf(world)}), at this table
            </h4>
            {tonight.map((entry) => (
              <button
                key={entry.instance}
                className="tonight-entry"
                data-done={entry.done || entry.passed || undefined}
                data-next={entry.next || undefined}
                onClick={() => select({ kind: 'instance', id: entry.instance })}
              >
                <Art pack={pack} id={entry.character} size={22} />
                <span className="grow">
                  {characterOf(pack, entry.character)?.name ?? entry.character}
                  {entry.delegate === undefined ? '' : ', ' + entry.delegate} (
                  {world.players.find((p) => p.id === entry.holder)?.name ?? 'Storyteller'})
                </span>
                <span className="chip">
                  {entry.kind === 'call' ? (entry.presents ? 'call' : 'not called') : entry.kind}
                  {entry.done ? ' · done' : entry.passed ? ' · passed' : entry.next ? ' · next' : ''}
                </span>
              </button>
            ))}
          </section>
        )}
        {nights ? (
          <NightSheet {...sheet} night={night} />
        ) : (
          <p className="error">
            The rulepack in use ({pack.name}) carries no night order, and this script lists none of its own. A rulepack
            built before night orders were added needs building and importing again.
          </p>
        )}
      </div>
    </div>
  );
};
