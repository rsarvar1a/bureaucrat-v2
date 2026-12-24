import { useMemo } from 'react';
import { TEAM_LABEL } from '@clocktower/characters';
import { setupCounts } from '@clocktower/setup';
import { CharacterGrid } from '../components/CharacterGrid';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { bagCounts, bagSize, clearBag, playerSeats, setBagCount, toggleBag } from '../game/reduce';
import { CORE_TEAMS, groupByTeam, isCore } from '../game/script';
import { run } from '../hotkeys/run';
import { apply } from '../store/games';
import { useKey, useTable } from '../store/hooks';

/**
 * Mode 4: which characters go in the bag. Shuffle draws a bag at random for the table; Assign
 * deals the bag onto the seats.
 */
export const SelectionPane = () => {
  const { game, script, lookup } = useTable();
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

  const status =
    seats === 0
      ? 'Add seats first.'
      : !wanted
        ? `${seats} players is too few for a game; five is the least.`
        : `${total} chosen for ${seats} players.`;

  return (
    <Modal
      title="Character selection"
      subtitle="Click a character to put it in the bag. Shift-click or right-click adds another of the same."
      size="wide"
      footer={
        <>
          <span className={ready ? 'ok' : 'muted'}>{status}</span>
          <span className="spacer" />
          <button className="ghost" disabled={total === 0} onClick={() => apply(clearBag)}>
            Clear
          </button>
          <button
            disabled={!wanted || !!short}
            onClick={() => run('selection.shuffle')}
            title={
              short
                ? 'This script has too few characters of a team for this table'
                : 'A random bag with the standard counts for this table'
            }
          >
            Shuffle <Kbd>{shuffleKey}</Kbd>
          </button>
          <button
            className="primary"
            disabled={!ready}
            onClick={() => run('selection.assign')}
            title={ready ? 'Deal the bag onto the seats at random' : 'The bag must hold one token for each player'}
          >
            Assign <Kbd>{assignKey}</Kbd>
          </button>
        </>
      }
    >
      <CharacterGrid
        groups={groups}
        picked={(character) => game.bag[character.id] ?? 0}
        onPick={(character, { shift }) =>
          apply((g) =>
            shift ? setBagCount(g, character.id, (g.bag[character.id] ?? 0) + 1) : toggleBag(g, character.id),
          )
        }
        heading={(group) =>
          isCore(group.team) ? (
            <span data-off={(wanted && chosen[group.team] !== wanted[group.team]) || undefined}>
              {chosen[group.team]}
              {wanted ? ` / ${wanted[group.team]}` : ''}
            </span>
          ) : null
        }
      />
      {groups.length === 0 && (
        <p className="muted">This script has no {TEAM_LABEL.townsfolk.toLowerCase()} or anything else to deal.</p>
      )}
      <p className="muted small">
        A dot on a token marks a character that changes the setup. The counts beside each team are the standard ones for
        the table; adjust for those characters yourself.
      </p>
    </Modal>
  );
};
