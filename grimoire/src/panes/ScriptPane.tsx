import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { fetchScript, readScript, type Loaded } from '../game/load';
import { setScript } from '../game/reduce';
import { EDITION_NAME, groupByTeam, scriptOf } from '../game/script';
import { EDITIONS } from '../game/types';
import { apply, useGame } from '../store/games';

const isAddress = (text: string): boolean => /^https?:\/\/\S+$/i.test(text.trim());

/**
 * Mode 2: which script is played. A base edition, or a script of one's own, given however it comes
 * to hand: a click chooses a file, and a paste or a drop takes a file, the JSON itself or its address.
 */
export const ScriptPane = () => {
  const game = useGame();
  const script = scriptOf(game.script);
  const custom = game.script.kind === 'custom';
  const picker = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  const take = (loaded: Loaded, from: string) => {
    if (!loaded.ok) return setError(loaded.reason);
    setError(null);
    apply((g) => setScript(g, { kind: 'custom', raw: loaded.raw, source: from }));
  };

  const takeFile = async (file: File) => take(readScript(await file.text()), file.name);

  const takeText = async (text: string) => {
    if (!text.trim()) return;
    if (!isAddress(text)) return take(readScript(text), 'pasted');
    setBusy(true);
    take(await fetchScript(text), text.trim());
    setBusy(false);
  };

  const takeData = (data: DataTransfer | null) => {
    if (!data) return false;
    const file = data.files[0];
    const text = data.getData('text');
    if (!file && !text.trim()) return false;
    void (file ? takeFile(file) : takeText(text));
    return true;
  };

  // A paste anywhere on the pane is a script, with nothing to click into first.
  const pasted = useRef(takeData);
  pasted.current = takeData;
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (pasted.current(event.clipboardData)) event.preventDefault();
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    takeData(event.dataTransfer);
  };

  const counts = groupByTeam(script.characters)
    .map((group) => `${group.characters.length} ${group.team}`)
    .join(' · ');

  return (
    <Modal title="Script">
      <div className="row">
        {EDITIONS.map((edition) => (
          <button
            key={edition}
            className="edition"
            data-edition={edition}
            data-on={(game.script.kind === 'edition' && game.script.edition === edition) || undefined}
            onClick={() => {
              setError(null);
              apply((g) => setScript(g, { kind: 'edition', edition }));
            }}
          >
            {EDITION_NAME[edition]}
          </button>
        ))}
      </div>

      <h3>Custom</h3>
      {custom && (
        <div className="current">
          <strong>{script.name ?? 'Custom script'}</strong>
          {script.author && <span className="muted"> by {script.author}</span>}
          <p className="muted">{counts || 'No characters.'}</p>
        </div>
      )}
      <button
        className="dropzone"
        data-over={over || undefined}
        disabled={busy}
        onClick={() => picker.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5M5 15v4h14v-4" />
        </svg>
        {busy ? (
          <span>Loading…</span>
        ) : (
          <span>
            Click to upload, or <Kbd>Ctrl+V</Kbd> to paste a file, JSON or a link
          </span>
        )}
      </button>
      <input
        ref={picker}
        type="file"
        hidden
        accept=".json,application/json"
        aria-label="Script file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void takeFile(file);
          event.target.value = '';
        }}
      />

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
};
