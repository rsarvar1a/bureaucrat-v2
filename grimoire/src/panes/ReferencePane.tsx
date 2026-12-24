import { useMemo } from 'react';
import { describe, TEAM_LABEL } from '@clocktower/characters';
import { jinxesFor } from '@clocktower/jinxes';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { alignmentOf, groupByTeam, iconsOf } from '../game/script';
import { useTable } from '../store/hooks';

/** The script as a sheet: every character's ability, and the jinxes between them. */
export const ReferencePane = () => {
  const { game, script, lookup } = useTable();
  const groups = useMemo(() => groupByTeam(script.characters), [script]);
  const jinxes = useMemo(() => jinxesFor(script.characters), [script]);
  const held = new Set(game.seats.map((seat) => seat.character));

  return (
    <Modal
      title={script.name ?? 'Custom script'}
      subtitle={script.author ? `by ${script.author}` : undefined}
      size="wide"
    >
      {groups.map((group) => (
        <section key={group.team} className="team" data-team={group.team}>
          <h3>{TEAM_LABEL[group.team]}</h3>
          <ul className="reference">
            {group.characters.map((character) => (
              <li key={character.id} data-held={held.has(character.id) || undefined}>
                <span className="night-icon">
                  <Icon sources={iconsOf(character, alignmentOf(character, null))} />
                </span>
                <div>
                  <strong>{character.name}</strong>
                  <p>{describe(character).ability ?? '—'}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {jinxes.length > 0 && (
        <section className="team">
          <h3>Jinxes</h3>
          <ul className="reference">
            {jinxes.map((jinx) => {
              const a = lookup(jinx.a);
              const b = lookup(jinx.b);
              return (
                <li key={`${jinx.a}+${jinx.b}`}>
                  <span className="night-icon pair">
                    {a && <Icon sources={iconsOf(a, alignmentOf(a, null))} />}
                    {b && <Icon sources={iconsOf(b, alignmentOf(b, null))} />}
                  </span>
                  <div>
                    <strong>
                      {a?.name ?? jinx.a} &amp; {b?.name ?? jinx.b}
                    </strong>
                    <p>{jinx.reason}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {groups.length === 0 && <p className="muted">This script has no characters.</p>}
    </Modal>
  );
};
