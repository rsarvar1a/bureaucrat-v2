import { useState } from 'react';
import { NO_PACK } from '../pack/blank';
import { useGame } from '../store/games';
import { usePackState } from '../store/hooks';
import { useUi } from '../store/ui';
import { Rulepacks } from './Rulepacks';

/**
 * What the page is while the game on the table has no rulepack to be drawn by: a new browser's
 * first game, which is of none yet; a game brought from elsewhere; or one from before there were
 * rulepacks. Nothing of the game is drawn, since nothing could be drawn rightly. It lists the
 * packs there are to choose or add, and for a game that names one, says which it is waiting for.
 */
export const PackGate = () => {
  const game = useGame();
  const state = usePackState();
  const open = useUi((ui) => ui.open);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  // A pack being read is there in a moment: say nothing until it is known to be missing.
  if (state !== 'missing') return <main className="grim" />;
  const none = game.pack === NO_PACK;

  return (
    <main className="grim gate">
      <div className="gate-card">
        <h1>{none ? 'Choose a rulepack' : 'This game needs a rulepack'}</h1>
        {none ? (
          <>
            <p>A rulepack is an implementation of a clocktower-like game.</p>
            <p>
              The rulepack defines the standard characters, editions, artwork, team names, and more generally all of the
              decisions required to build grimoires for that particular game.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong>{game.name}</strong> uses the <code>{game.pack}</code> rulepack, which is not loaded.
            </p>
            <p>Please add a compatible pack or things will not work as expected!</p>
          </>
        )}
        <Rulepacks
          onNote={setNote}
          needs={none ? undefined : game.pack}
          beside={
            <button className="ghost" onClick={() => open({ kind: 'games' })}>
              Other games
            </button>
          }
        />
        {note && (
          <p className={note.error ? 'error' : 'muted'} role={note.error ? 'alert' : 'status'}>
            {note.text}
          </p>
        )}
      </div>
    </main>
  );
};
