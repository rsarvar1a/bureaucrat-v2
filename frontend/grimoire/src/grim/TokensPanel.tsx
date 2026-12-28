import { useAbilityTip } from '../components/Ability';
import { Token } from '../components/Token';
import { bluffsOf } from '../game/reduce';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';
import { FloatingPanel } from './FloatingPanel';

const SIZE = 52;

/**
 * The two panels of the left edge, one for each tray the rulepack has: the extras in play, which
 * hold no seat, and under them the bluffs, a few characters nobody holds. A pack without a tray
 * has no panel for it. Gone while the grimoire is hidden.
 */
export const TokensPanel = () => {
  const { over, card } = useAbilityTip(250);
  const { game, pack, lookup } = useTable();
  const open = useUi((state) => state.open);
  const bluffs = pack.trays?.bluffs;
  const extras = pack.trays?.extras;
  if (!game.grimShown) return null;

  return (
    <>
      {extras && (
        <FloatingPanel id="extras" side="left" title={extras.label} label={extras.label}>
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
        </FloatingPanel>
      )}
      {bluffs && (
        <FloatingPanel
          id="bluffs"
          side="left"
          under={extras ? 'extras' : undefined}
          title={bluffs.label}
          label={bluffs.label}
        >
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
        </FloatingPanel>
      )}
      {card}
    </>
  );
};
