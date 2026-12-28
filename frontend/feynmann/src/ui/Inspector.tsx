// What is selected, in full: the character's picture, ability and almanac, the reason for its state,
// and what the last mutation did.

import { reading, standing } from '../engine/derive';
import { instanceName } from '../engine/make';
import { characterOf, imageOf, jinxWords, toneColor, typeOf } from '../pack/types';
import { useStore } from '../store';
import { Art } from './Art';
import { Backfill } from './Backfill';

export const Inspector = () => {
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    selected = useStore((s) => s.selected);
  const world = at(tree, tree.cursor),
    r = reading(world);
  const instance = selected?.kind === 'instance' ? world.instances.find((x) => x.id === selected.id) : undefined;
  const player =
    selected?.kind === 'player'
      ? world.players.find((p) => p.id === selected.id)
      : instance
        ? world.players.find((p) => p.id === instance.holder)
        : undefined;
  const field = selected?.kind === 'field' ? world.fields.find((f) => f.id === selected.id) : undefined;
  const fieldSource = field ? world.instances.find((x) => x.id === field.source) : undefined;
  const character = characterOf(pack, instance?.ability ?? player?.character ?? fieldSource?.ability ?? null),
    picture = imageOf(pack, character?.id ?? null);
  const now = instance ? standing(world, r, instance) : null,
    type = typeOf(pack, character?.id ?? null);
  return (
    <div className="inspector" data-role={character ? '' : undefined}>
      <div className="inspector-summary">
        <Backfill />
        <h2>What happened</h2>
        {world.log.length === 0 ? (
          <p className="muted small">Nothing yet.</p>
        ) : (
          <ul className="log">
            {world.log.map((line, n) => (
              <li key={n}>{line}</li>
            ))}
          </ul>
        )}
        {world.unsettled && <p className="error">No consistent arrangement of fields was found for this state.</p>}
        <h2>Selected</h2>
        {field && (
          <p>
            A droison field,{' '}
            {world.active.includes(field.id) ? 'in force' : r.live(field) ? 'live but not in force' : 'ended'}.
          </p>
        )}
        {player && (
          <p className="named">
            <Art pack={pack} id={player.character} size={26} />
            <b>{player.name}</b> · {player.alive ? 'alive' : 'dead'} · {player.alignment ?? 'no alignment'}
            {r.droisoners(player.id).length > 0 ? ' · droisoned' : ''}
          </p>
        )}
        {instance && now && (
          <p>
            {instance.jinx === undefined ? (
              <>
                The <b>{character?.name}</b> ability
              </>
            ) : (
              <>
                The <b>{instanceName(pack, instance)}</b>
              </>
            )}{' '}
            is <span className={'chip ' + now.state}>{now.state}</span> {now.why}.{instance.spent ? ' Spent.' : ''}
            {r.instantiated(instance.id) && !r.husk(instance.id)
              ? r.presents(instance.id)
                ? ' Presented to its holder.'
                : ' Not called.'
              : ''}
          </p>
        )}
      </div>
      {character && (
        <div className="well card">
          <div className="card-head">
            <span className="token" style={{ borderColor: toneColor(type) }}>
              {picture ? <img src={picture} alt="" /> : character.name.slice(0, 1)}
            </span>
            <div>
              <h3>{character.name}</h3>
              <span className="type" style={{ color: toneColor(type) }}>
                {type?.label}
              </span>
            </div>
          </div>
          <p className="ability-text">
            {instance?.jinx === undefined ? character.ability : (jinxWords(pack, instance.jinx) ?? character.ability)}
          </p>
          {character.trigger && (
            <p className="trigger-note">
              <b>Trigger.</b> Acts on {character.trigger}, judged just before it.
              {character.nightEntry === 'reminder' &&
                ' Its place on the night sheet is a reminder: nothing happens there.'}
            </p>
          )}
          {character.almanac && (
            <details>
              <summary>Almanac</summary>
              <div className="almanac">{character.almanac}</div>
            </details>
          )}
        </div>
      )}
    </div>
  );
};
