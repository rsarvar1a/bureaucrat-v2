import { useEffect, useRef, useState, type DragEvent } from 'react';
import { readClipboard, useTouch } from '../store/screen';
import { pack, unpack } from '@clocktower/pack';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { loadState, stateOf } from '../game/state';
import type { Rulepack } from '../pack/types';
import { keepCarried, packsFor } from '../store/carried';
import { apply, useGame } from '../store/games';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';

/**
 * The game on the table as one line of text, to copy somewhere else (the bot keeps one for a
 * game), and the way back: a paste, a drop or a file lays a state over this game. Undo takes a
 * load back. Asked to, the line carries the game's rulepack too (megabytes of it, with pictures),
 * and a state that carries one has it kept on loading.
 */
const size = (length: number) =>
  length < 1024 * 1024 ? `${Math.max(1, Math.round(length / 1024))} KB` : `${(length / 1024 / 1024).toFixed(1)} MB`;

/** A line too long to be worth putting in a field whole is shown by its start. */
const SHOWN = 4000;

export const StatePane = () => {
  const game = useGame();
  const close = useUi((state) => state.close);
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const touch = useTouch();
  const carryPack = useSettings((state) => state.carryPack);
  const setSetting = useSettings((state) => state.set);
  // The pack is read once for the pane, not on every change to the game.
  const [carried, setCarried] = useState<Rulepack | null>(null);
  useEffect(() => {
    let live = true;
    if (!carryPack) return setCarried(null);
    void packsFor([game.pack]).then(([found]) => live && setCarried(found ?? null));
    return () => {
      live = false;
    };
  }, [carryPack, game.pack]);

  useEffect(() => {
    let live = true;
    if (carryPack && !carried) return;
    const state = carried ? { ...stateOf(game), rulepack: carried } : stateOf(game);
    void pack(state).then((packed) => live && setText(packed));
    return () => {
      live = false;
    };
  }, [game, carryPack, carried]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // No clipboard off a secure page: the text is there to be selected by hand.
      setError('Select the text and copy it.');
    }
  };

  const save = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${game.name.replace(/[^\w.-]+/g, '_') || 'game'}.grimoire`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const load = async (given: string) => {
    const raw = await unpack(given);
    const next = loadState(game, raw);
    if (!next) return setError('That is not a game from a grimoire.');
    await keepCarried(raw).catch(() => 0);
    apply(() => next);
    close();
  };

  const take = (data: DataTransfer | null) => {
    if (!data) return false;
    const file = data.files[0];
    const pasted = data.getData('text');
    if (!file && !pasted.trim()) return false;
    void (file ? file.text().then(load) : load(pasted));
    return true;
  };

  const pasted = useRef(take);
  pasted.current = take;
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
    take(event.dataTransfer);
  };

  return (
    <Modal title="Gamestate">
      <div className="row">
        <input
          readOnly
          className="grow mono"
          value={text.length > SHOWN ? `${text.slice(0, 80)}… (${size(text.length)})` : text}
          aria-label="This game, as text"
          onFocus={(event) => event.target.select()}
        />
        <button className="primary" disabled={!text} onClick={() => void copy()}>
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button disabled={!text} onClick={save}>
          Save
        </button>
      </div>
      <label
        className="check"
        title="The line then opens in a browser that does not have the rulepack. It is much larger."
      >
        <input
          type="checkbox"
          checked={carryPack}
          onChange={(event) => setSetting({ carryPack: event.target.checked })}
        />
        Include the rulepack{carryPack && text.length > SHOWN ? ` (${size(text.length)})` : ''}
      </label>

      <h3>Load</h3>
      <button
        className="dropzone"
        data-over={over || undefined}
        onClick={() => picker.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v12M7 11l5 5 5-5M5 19h14" />
        </svg>
        {touch ? (
          <span>Tap to choose a saved gamestate</span>
        ) : (
          <span>
            Click to upload, or <Kbd>Ctrl+V</Kbd> to paste a gamestate over this game
          </span>
        )}
      </button>
      {touch && (
        <button
          className="ghost paste"
          onClick={() =>
            void readClipboard().then((given) => {
              if (given?.trim()) void load(given);
            })
          }
        >
          Paste from clipboard
        </button>
      )}
      <input
        ref={picker}
        type="file"
        hidden
        aria-label="Gamestate file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void file.text().then(load);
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
