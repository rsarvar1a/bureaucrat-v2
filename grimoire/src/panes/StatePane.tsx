import { useEffect, useRef, useState, type DragEvent } from 'react';
import { readClipboard, useTouch } from '../store/screen';
import { pack, unpack } from '@clocktower/pack';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { loadState, stateOf } from '../game/state';
import { apply, useGame } from '../store/games';
import { useUi } from '../store/ui';

/**
 * The game on the table as one line of text, to copy somewhere else (the bot keeps one for a
 * game), and the way back: a paste, a drop or a file lays a state over this game. Undo takes a
 * load back.
 */
export const StatePane = () => {
  const game = useGame();
  const close = useUi((state) => state.close);
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const touch = useTouch();

  useEffect(() => {
    let live = true;
    void pack(stateOf(game)).then((packed) => live && setText(packed));
    return () => {
      live = false;
    };
  }, [game]);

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
    const next = loadState(game, await unpack(given));
    if (!next) return setError('That is not a game from a grimoire.');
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
          value={text}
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
