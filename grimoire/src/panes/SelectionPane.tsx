import { useMemo, useState } from 'react';
import { setupCounts } from '@clocktower/setup';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { AlignmentCycle, FOOTER, TokenBox } from '../components/TokenBox';
import {
  bagCounts,
  bagHolds,
  bagKey,
  bagSize,
  clearBag,
  dropFromBag,
  fromBagKey,
  playerSeats,
  setBagCount,
} from '../game/reduce';
import { CORE_TEAMS, groupByTeam } from '../game/script';
import type { Alignment } from '../game/types';
import { run } from '../hotkeys/run';
import { apply } from '../store/games';
import { useKey, useTable } from '../store/hooks';

/**
 * Mode 4: which characters go in the bag. A click puts one in or takes it out; shift-click or
 * right-click adds another. The button in the footer is the alignment a token goes in as. Shuffle
 * draws a bag at random for the table; Assign deals the bag onto the seats.
 */
export const SelectionPane = () => {
  const { game, script, lookup } = useTable();
  const [alignment, setAlignment] = useState<Alignment | null>(null);
  const groups = useMemo(() => groupByTeam(script.characters, CORE_TEAMS), [script]);
  const seats = playerSeats(game, lookup).length;
  const wanted = setupCounts(seats);
  const chosen = bagCounts(game, lookup);
  const total = bagSize(game);
  const shuffleKey = useKey('selection.shuffle');
  const assignKey = useKey('selection.assign');
  const ready = seats > 0 && total === seats;
  const short =
    wanted && CORE_TEAMS.some((team) => (groups.find((g) => g.team === team)?.characters.length ?? 0) < wanted[team]);

  // A token already in the bag is drawn as it will be dealt; the rest as the button says.
  const dealtAs = (character: string): Alignment | null =>
    Object.keys(game.bag)
      .map(fromBagKey)
      .find((token) => token.character === character)?.alignment ?? null;

  return (
    <Modal
      footer={
        <>
          <span className="counts">
            {CORE_TEAMS.map((team) => (
              <span key={team} data-team={team} data-off={(wanted && chosen[team] !== wanted[team]) || undefined}>
                {chosen[team]}
                {wanted ? `/${wanted[team]}` : ''}
              </span>
            ))}
            <span className={ready ? 'ok' : 'muted'}>
              {total}/{seats}
            </span>
          </span>
          <span className="spacer" />
          <AlignmentCycle value={alignment} onChange={setAlignment} />
          <button className="ghost" disabled={total === 0} onClick={() => apply(clearBag)}>
            Clear
          </button>
          <button disabled={!wanted || !!short} onClick={() => run('selection.shuffle')}>
            Shuffle <Kbd>{shuffleKey}</Kbd>
          </button>
          <button className="primary" disabled={!ready} onClick={() => run('selection.assign')}>
            Assign <Kbd>{assignKey}</Kbd>
          </button>
        </>
      }
    >
      <TokenBox
        reserve={FOOTER}
        groups={groups}
        alignment={(character) => (bagHolds(game, character.id) ? dealtAs(character.id) : alignment)}
        picked={(character) => bagHolds(game, character.id)}
        onPick={(character, { shift }) =>
          apply((g) => {
            const key = bagKey(character.id, alignment);
            if (shift) return setBagCount(g, key, (g.bag[key] ?? 0) + 1);
            return bagHolds(g, character.id) ? dropFromBag(g, character.id) : setBagCount(g, key, 1);
          })
        }
      />
    </Modal>
  );
};
