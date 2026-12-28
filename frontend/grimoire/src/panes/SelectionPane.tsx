import { useMemo, useState } from 'react';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { teamStyle } from '../components/paint';
import { TypeMark } from '../components/TypeMark';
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
import { dealtTypes, groupByTeam } from '../game/script';
import type { Alignment } from '../game/types';
import { run } from '../hotkeys/run';
import { setupCounts, typeLabel } from '../pack/rules';
import { apply } from '../store/games';
import { useKey, useTable } from '../store/hooks';

/**
 * Mode 4: which characters go in the bag. A click puts one in or takes it out; shift-click or
 * right-click adds another. The button in the footer is the alignment a token goes in as. Shuffle
 * draws a bag at random for the table, where the rulepack says how many of each type sit down;
 * Assign deals the bag onto the seats.
 */
export const SelectionPane = () => {
  const { game, pack, script, lookup } = useTable();
  const [alignment, setAlignment] = useState<Alignment | null>(null);
  const dealt = useMemo(() => dealtTypes(pack), [pack]);
  const groups = useMemo(() => groupByTeam(pack, script.characters, dealt), [pack, script, dealt]);
  const seats = playerSeats(game, pack, lookup).length;
  const wanted = setupCounts(pack, seats);
  const chosen = bagCounts(game, pack, lookup);
  const total = bagSize(game);
  const shuffleKey = useKey('selection.shuffle');
  const assignKey = useKey('selection.assign');
  const ready = seats > 0 && total === seats;
  const short =
    wanted && dealt.some((team) => (groups.find((g) => g.team === team)?.characters.length ?? 0) < (wanted[team] ?? 0));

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
            {dealt.map((team) => (
              <span
                key={team}
                data-team={team}
                style={teamStyle(pack, team)}
                title={typeLabel(pack, team)}
                data-off={(wanted && chosen[team] !== wanted[team]) || undefined}
              >
                <TypeMark team={team} />
                {chosen[team] ?? 0}
                {wanted ? `/${wanted[team] ?? 0}` : ''}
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
          {pack.setup && (
            <button disabled={!wanted || !!short} onClick={() => run('selection.shuffle')}>
              Shuffle <Kbd>{shuffleKey}</Kbd>
            </button>
          )}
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
