import { useAbilityTip } from '../components/Ability';
import { Token } from '../components/Token';
import { bluffsOf } from '../game/reduce';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';
import { FloatingPanel } from './FloatingPanel';

const SIZE = 52;

/**
 * The left panel: the trays the rulepack has. The bluffs, a few characters nobody holds; and the
 * extras in play, which hold no seat. A pack with neither has no such panel. Gone while the
 * grimoire is hidden.
 */
export const TokensPanel = () => {
  const { over, card } = useAbilityTip(250);
  const { game, pack, lookup } = useTable();
  const open = useUi((state) => state.open);
  const bluffs = pack.trays?.bluffs;
  const extras = pack.trays?.extras;
  if (!game.grimShown || (!bluffs && !extras)) return null;

  return (
    <FloatingPanel
      id="left"
      side="left"
      title={[bluffs?.label, extras?.label].filter(Boolean).join(' & ')}
      label={bluffs?.label ?? extras?.label ?? ''}
    >
      {bluffs && (
        <>
          <h5>{bluffs.label}</h5>
          <div className="panel-tokens">
            {bluffsOf(game, bluffs.count).map((bluff, index) => {
              const character = lookup(bluff);
              return (
                <button
                  key={index}
                  className="seat-token"
                  onClick={() => open({ kind: 'bluff', index })}
                  title={character ? undefined : `Choose: ${bluffs.label}`}
                  {...over(character)}
                >
                  <Token character={character} size={SIZE} empty="+" />
                </button>
              );
            })}
          </div>
        </>
      )}
      {extras && (
        <>
          <h5>{extras.label}</h5>
          <div className="panel-tokens">
            {game.npcs.map((npc) => {
              const character = lookup(npc);
              return (
                <button
                  key={npc}
                  className="seat-token"
                  onClick={() => open({ kind: 'npcs' })}
                  title={character ? undefined : npc}
                  {...over(character)}
                >
                  <Token character={character} size={SIZE} empty="?" />
                </button>
              );
            })}
            <button className="seat-token" onClick={() => open({ kind: 'npcs' })} title={`Choose: ${extras.label}`}>
              <Token character={null} size={SIZE} empty="+" />
            </button>
          </div>
        </>
      )}
      {card}
    </FloatingPanel>
  );
};
