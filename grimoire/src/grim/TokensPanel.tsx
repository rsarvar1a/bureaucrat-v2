import { useAbilityTip } from '../components/Ability';
import { Token } from '../components/Token';
import { useTable } from '../store/hooks';
import { useUi } from '../store/ui';
import { FloatingPanel } from './FloatingPanel';

const SIZE = 52;

/** The left panel: the three demon bluffs, and the Fabled and Loric in play. Gone while the grimoire is hidden. */
export const TokensPanel = () => {
  const { over, card } = useAbilityTip(250);
  const { game, lookup } = useTable();
  const open = useUi((state) => state.open);
  if (!game.grimShown) return null;

  return (
    <FloatingPanel id="left" side="left" title="Bluffs & Fabled" label="Bluffs">
      <h5>Demon bluffs</h5>
      <div className="panel-tokens">
        {game.bluffs.map((bluff, index) => {
          const character = lookup(bluff);
          return (
            <button
              key={index}
              className="seat-token"
              onClick={() => open({ kind: 'bluff', index })}
              title={character ? undefined : 'Choose a bluff'}
              {...over(character)}
            >
              <Token character={character} size={SIZE} empty="+" />
            </button>
          );
        })}
      </div>
      <h5>Fabled &amp; Loric</h5>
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
        <button className="seat-token" onClick={() => open({ kind: 'npcs' })} title="Choose Fabled and Loric">
          <Token character={null} size={SIZE} empty="+" />
        </button>
      </div>
      {card}
    </FloatingPanel>
  );
};
