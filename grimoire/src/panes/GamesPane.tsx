import { useState } from 'react';
import { Modal } from '../components/Modal';
import { scriptName } from '../game/script';
import type { Game } from '../game/types';
import { useGames } from '../store/games';
import { useUi } from '../store/ui';

const download = (game: Game) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(game, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${game.name.replace(/[^\w.-]+/g, '_') || 'game'}.grimoire.json`;
  link.click();
  URL.revokeObjectURL(url);
};

/** Every game kept in this browser. Each is its own table; one is open at a time. */
export const GamesPane = () => {
  const { games, currentId, create, select, rename, duplicate, remove, adopt } = useGames();
  const close = useUi((state) => state.close);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = Object.values(games).sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <Modal
      title="Games"
      subtitle="Kept in this browser only. Export a game to move it or to keep a copy."
      footer={
        <>
          <label className="button ghost">
            Import…
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                let raw: unknown = null;
                try {
                  raw = JSON.parse(await file.text());
                } catch {
                  /* reported below */
                }
                setError(adopt(raw) ? null : 'That file is not a game exported from here.');
              }}
            />
          </label>
          <span className="spacer" />
          <button className="primary" onClick={() => create()}>
            New game
          </button>
        </>
      }
    >
      <ul className="game-list">
        {list.map((game) => (
          <li key={game.id} data-on={game.id === currentId || undefined}>
            <div className="grow">
              <input
                value={game.name}
                aria-label="Name of the game"
                onChange={(event) => rename(game.id, event.target.value)}
              />
              <p className="muted small">
                {scriptName(game.script)} · {game.seats.length} seats · {new Date(game.updatedAt).toLocaleString()}
              </p>
            </div>
            {game.id === currentId ? (
              <span className="ok">Open</span>
            ) : (
              <button
                className="primary"
                onClick={() => {
                  select(game.id);
                  close();
                }}
              >
                Open
              </button>
            )}
            <button className="ghost" onClick={() => duplicate(game.id)}>
              Duplicate
            </button>
            <button className="ghost" onClick={() => download(game)}>
              Export
            </button>
            <button
              className={deleting === game.id ? 'danger' : 'ghost'}
              onBlur={() => setDeleting(null)}
              onClick={() => {
                if (deleting === game.id) remove(game.id);
                setDeleting(deleting === game.id ? null : game.id);
              }}
            >
              {deleting === game.id ? 'Delete for good?' : 'Delete'}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
};
