// What a site is while the game or scenario that is open has no rulepack to be drawn by: a new
// browser's first, which is of none yet, or one brought from elsewhere. Nothing of it is drawn,
// since nothing could be drawn rightly. It lists the packs there are to choose or add, and for one
// that names a pack, says which it is waiting for. The same in both sites, to the word.

import { useRef, useState, type ReactNode } from 'react';

export type GatePack = { key: string; title: string; detail: string };
export type GateNote = { error: boolean; text: string };

export const PackGate = ({
  frame = 'gate',
  needs,
  kept,
  current,
  offered,
  use,
  add,
  take,
  beside,
}: {
  /** The classes of the page it stands in for. */
  frame?: string;
  /** What is waiting for a pack that is not here, and the id of that pack; null where none is named yet. */
  needs: { name: string; pack: string } | null;
  /** The packs this browser keeps, and which of them is in use. */
  kept: readonly GatePack[];
  current: string | null;
  /** The site's own that are not yet here: fetched when pressed. */
  offered: readonly GatePack[];
  use: (key: string) => void | Promise<void>;
  /** Fetches and keeps one of the site's; answers what to say of it. */
  add: (key: string) => Promise<GateNote | null>;
  /** Reads and keeps one from a file. */
  take: (file: File) => Promise<GateNote | null>;
  /** What goes in the row with the import button. */
  beside?: ReactNode;
}) => {
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<GateNote | null>(null);
  const work = async (what: string, done: Promise<GateNote | null>) => {
    setBusy(what);
    setNote(await done);
    setBusy(null);
  };
  return (
    <main className={frame}>
      <div className="gate-card">
        <h1>{needs ? 'This game needs a rulepack' : 'Choose a rulepack'}</h1>
        {needs ? (
          <>
            <p>
              <strong>{needs.name}</strong> uses the <code>{needs.pack}</code> rulepack, which is not loaded.
            </p>
            <p>Please add a compatible pack or things will not work as expected!</p>
          </>
        ) : (
          <>
            <p>A rulepack is an implementation of a clocktower-like game.</p>
            <p>
              The rulepack defines the standard characters, editions, artwork, team names, and more generally all of the
              decisions required to build grimoires for that particular game.
            </p>
          </>
        )}
        <div className="packs">
          {kept.map((pack) => (
            <div key={pack.key} className="pack-row" data-on={pack.key === current || undefined}>
              <button
                className="pack-use"
                aria-pressed={pack.key === current}
                onClick={() => {
                  setNote(null);
                  void use(pack.key);
                }}
              >
                <strong>{pack.title}</strong>
                <span className="muted">{pack.detail}</span>
              </button>
            </div>
          ))}
          {offered.map((pack) => (
            <div key={pack.key} className="pack-row" data-offered>
              <button className="pack-use" disabled={busy !== null} onClick={() => void work(pack.key, add(pack.key))}>
                <strong>{pack.title}</strong>
                <span className="muted">
                  {busy === pack.key ? 'Fetching…' : `${pack.detail} · comes with this site`}
                </span>
              </button>
              <button className="ghost" disabled={busy !== null} onClick={() => void work(pack.key, add(pack.key))}>
                Add
              </button>
            </div>
          ))}
          <div className="pack-actions">
            <button className="ghost" disabled={busy !== null} onClick={() => picker.current?.click()}>
              {busy === 'file' ? 'Reading…' : 'Import a rulepack file…'}
            </button>
            {beside}
          </div>
          <input
            ref={picker}
            type="file"
            hidden
            accept=".json,application/json"
            aria-label="Rulepack file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void work('file', take(file));
            }}
          />
        </div>
        {note && (
          <p className={note.error ? 'error' : 'muted'} role={note.error ? 'alert' : 'status'}>
            {note.text}
          </p>
        )}
      </div>
    </main>
  );
};
