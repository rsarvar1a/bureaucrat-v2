import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';
import { LibraryPick } from '@shared/library/Pick';
import { editionOf, keptAs, scriptAuthor, scriptSize } from '@shared/library/scripts';
import { Kbd } from '../components/Controls';
import { Modal } from '../components/Modal';
import { fetchScript, readScript, type Loaded } from '../game/load';
import { isImageUrl, setBackground, setPack, setScript } from '../game/reduce';
import { groupByTeam } from '../game/script';
import type { Background } from '../game/types';
import { packTitle } from '../pack/revive';
import { typeLabel } from '../pack/rules';
import { PACK_FORMAT } from '../pack/types';
import { MAX_ASSET_BYTES, prepareImage, putAsset } from '../store/assets';
import { apply } from '../store/games';
import { layScript, openLibrary, useLibrary } from '../store/library';
import { keyInUse, usePacks } from '../store/packs';
import { useBackgroundUrl, useTable } from '../store/hooks';
import { importPack, packDetail, playWith } from './Rulepacks';
import { readClipboard, useTouch } from '../store/screen';

const isAddress = (text: string): boolean => /^https?:\/\/\S+$/i.test(text.trim());

/** One place a thing goes in by any road: a click chooses a file, and a file may be dropped on it. */
const Dropzone = ({
  accept,
  label,
  busy,
  icon,
  onFile,
  onData,
  onText,
  touchHint,
  children,
}: {
  accept: string;
  label: string;
  busy?: boolean;
  icon: ReactNode;
  onFile: (file: File) => void;
  onData: (data: DataTransfer) => void;
  /** What a screen with no Ctrl+V is given instead: a button that reads the clipboard into this. */
  onText: (text: string) => void;
  touchHint: string;
  children: ReactNode;
}) => {
  const touch = useTouch();
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <>
      <button
        className="dropzone"
        data-over={over || undefined}
        disabled={busy}
        onClick={() => picker.current?.click()}
        onDragOver={(event: DragEvent) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event: DragEvent) => {
          event.preventDefault();
          setOver(false);
          onData(event.dataTransfer);
        }}
      >
        {icon}
        {busy ? <span>Loading…</span> : <span>{touch ? touchHint : children}</span>}
      </button>
      {touch && (
        <button
          className="ghost paste"
          disabled={busy}
          onClick={() => void readClipboard().then((text) => text?.trim() && onText(text))}
        >
          Paste from clipboard
        </button>
      )}
      <input
        ref={picker}
        type="file"
        hidden
        accept={accept}
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
    </>
  );
};

/** Whether the text of a file is a rulepack's and not a script's. */
const isPack = (text: string): boolean => {
  try {
    const raw: unknown = JSON.parse(text);
    return (
      !!raw && typeof raw === 'object' && !Array.isArray(raw) && (raw as { format?: unknown }).format === PACK_FORMAT
    );
  } catch {
    return false;
  }
};

/**
 * Mode 2: which game is played, which script of it, and what is drawn behind it. The game is a
 * rulepack, chosen from those kept; the script is one of the pack's own, one kept in the library or a
 * file of one's own, which is then kept too. Keeping house among either is the library's (`LibraryPane`). Either, and a background,
 * is given however it comes to hand: a click chooses a file, and a paste or a drop takes a file,
 * the thing itself or its address. A paste anywhere on the pane goes by what it is: a picture is
 * a background, a rulepack is added and used, anything else is a script.
 */
export const ScriptPane = () => {
  const { game, pack, script } = useTable();
  const custom = game.script.kind === 'custom';
  const shown = useBackgroundUrl(game.background);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'script' | 'background' | null>(null);

  // A script that comes in by any road is played and kept: it is in the library for the next game.
  const take = (loaded: Loaded, from: string) => setError(layScript(loaded, from, pack));
  const installed = usePacks((state) => state.installed);
  const using = usePacks((state) => state.using);
  const kept = useLibrary((state) => state.scripts.files);
  // The kept script this game is on, if what it is on is kept: a game from elsewhere may bring one that is not.
  const mine = game.script.kind === 'custom' ? keptAs(kept, game.script.raw) : undefined;

  // A rulepack given where a script was expected is kept and becomes this game's.
  const takeFileText = async (text: string, from: string) => {
    if (!isPack(text)) return take(readScript(text, pack), from);
    setBusy('script');
    const read = await importPack(text);
    setNote(read.note);
    if (read.pack) apply((g) => setPack(g, read.pack!));
    setBusy(null);
  };

  const takeScriptFile = async (file: File) => takeFileText(await file.text(), file.name);

  const takeScriptText = async (text: string) => {
    if (!text.trim()) return;
    if (!isAddress(text)) return takeFileText(text, 'pasted');
    setBusy('script');
    take(await fetchScript(text, pack), text.trim());
    setBusy(null);
  };

  const backed = (background: Background | null) => {
    setError(null);
    apply((g) => setBackground(g, background));
  };

  const takeImage = async (file: Blob) => {
    if (!file.type.startsWith('image/')) return setError('That is not a picture.');
    setBusy('background');
    try {
      const kept = await prepareImage(file);
      if (kept.size > MAX_ASSET_BYTES) setError('That picture is too large to keep.');
      else backed({ kind: 'asset', id: await putAsset(kept) });
    } catch {
      setError('That picture could not be kept in this browser.');
    }
    setBusy(null);
  };

  const takeImageData = (data: DataTransfer) => {
    const file = data.files[0];
    const text = data.getData('text').trim();
    if (file) void takeImage(file);
    else if (isAddress(text)) backed({ kind: 'url', url: text });
    else if (text) setError('That is not a picture or the address of one.');
  };

  const takeScriptData = (data: DataTransfer) => {
    const file = data.files[0];
    if (file) void takeScriptFile(file);
    else void takeScriptText(data.getData('text'));
  };

  // A paste anywhere on the pane, with nothing to click into first.
  const pasted = useRef<(data: DataTransfer | null) => boolean>(() => false);
  pasted.current = (data) => {
    if (!data) return false;
    const file = data.files[0];
    const text = data.getData('text');
    if (!file && !text.trim()) return false;
    if (file?.type.startsWith('image/') || (!file && isImageUrl(text))) takeImageData(data);
    else takeScriptData(data);
    return true;
  };
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (pasted.current(event.clipboardData)) event.preventDefault();
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const counts = groupByTeam(pack, script.characters)
    .map((group) => `${group.characters.length} ${typeLabel(pack, group.team).toLowerCase()}`)
    .join(' · ');
  // One of the pack's own scripts is on when the game names it, or names one the pack lacks and so reads as the first.
  const edition = game.script.kind === 'edition' ? game.script.edition : null;
  const playing = edition === null ? null : (pack.scripts.find((own) => own.id === edition) ?? pack.scripts[0])?.id;

  return (
    <Modal title="Script">
      <h3>Rulepack</h3>
      <div className="row library-row">
        <LibraryPick
          label="Rulepack"
          placeholder="Type to find a rulepack…"
          none="No rulepack kept is called that"
          items={installed.map((info) => ({ id: info.key, name: packTitle(info), detail: packDetail(info) }))}
          value={keyInUse({ installed, using }, game.pack)}
          onPick={(key) => {
            setNote(null);
            void playWith(key);
          }}
        />
        <button className="ghost" title="Add, update, export and remove rulepacks" onClick={() => openLibrary('packs')}>
          Rulepacks…
        </button>
      </div>
      {note && (
        <p className={note.error ? 'error' : 'muted'} role={note.error ? 'alert' : 'status'}>
          {note.text}
        </p>
      )}

      <h3>Script</h3>
      <div className="row editions">
        {pack.scripts.map((own) => (
          <button
            key={own.id}
            className="edition"
            style={own.color ? ({ ['--edition' as string]: own.color } as CSSProperties) : undefined}
            data-on={playing === own.id || undefined}
            onClick={() => {
              setError(null);
              apply((g) => setScript(g, { kind: 'edition', edition: own.id }, pack));
            }}
          >
            {own.name}
          </button>
        ))}
      </div>

      <h3>Custom</h3>
      <div className="row library-row">
        <LibraryPick
          label="Kept script"
          placeholder={Object.keys(kept).length > 0 ? 'Type to find a kept script…' : 'No scripts kept yet'}
          none={Object.keys(kept).length > 0 ? 'No script kept is called that' : 'A script loaded below is kept here'}
          // A kept copy of one of the pack's own is a button above: only the rest are listed.
          items={Object.values(kept)
            .filter((one) => !editionOf(one, pack.id, pack.scripts))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((one) => ({
              id: one.id,
              name: one.name,
              detail: [scriptAuthor(one.raw), `${scriptSize(one.raw)} characters`].filter(Boolean).join(' · '),
            }))}
          value={mine?.id ?? null}
          onPick={(id) => {
            const one = kept[id];
            if (one) take(readScript(JSON.stringify(one.raw), pack), one.name);
          }}
        />
        <button
          className="ghost"
          title="Rename, sort, export and remove kept scripts"
          onClick={() => openLibrary('scripts')}
        >
          Scripts…
        </button>
      </div>
      {custom && (
        <div className="current">
          <strong>{script.name ?? 'Custom script'}</strong>
          {script.author && <span className="muted"> by {script.author}</span>}
          <p className="muted">{counts || 'No characters.'}</p>
          {game.script.kind === 'custom' && !mine && (
            <button
              className="keep-script"
              title="This game came with a script the library does not have: keep it there"
              onClick={() =>
                game.script.kind === 'custom' && useLibrary.getState().keepScript(game.script.raw, script.name)
              }
            >
              Save to library
            </button>
          )}
        </div>
      )}
      <Dropzone
        accept=".json,application/json"
        label="Script file"
        busy={busy === 'script'}
        onFile={(file) => void takeScriptFile(file)}
        onData={takeScriptData}
        onText={(text) => void takeScriptText(text)}
        touchHint="Tap to choose a script file"
        icon={
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 16V4M7 9l5-5 5 5M5 15v4h14v-4" />
          </svg>
        }
      >
        Click to upload, or <Kbd>Ctrl+V</Kbd> to paste a file, JSON or a link
      </Dropzone>

      <h3>Background</h3>
      {game.background && (
        <div className="current backdrop-now">
          {shown && <img key={shown} src={shown} alt="" onError={(event) => (event.currentTarget.hidden = true)} />}
          <span className="grow muted">
            {game.background.kind === 'url' ? game.background.url : 'Kept in this browser'}
          </span>
          <button className="ghost" onClick={() => backed(null)}>
            Remove
          </button>
        </div>
      )}
      <Dropzone
        accept="image/*"
        label="Background picture"
        busy={busy === 'background'}
        onFile={(file) => void takeImage(file)}
        onData={takeImageData}
        onText={(text) =>
          isAddress(text)
            ? backed({ kind: 'url', url: text.trim() })
            : setError('That is not the address of a picture.')
        }
        touchHint="Tap to choose a picture"
        icon={
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4" />
            <circle cx="15.5" cy="9" r="1.5" />
          </svg>
        }
      >
        Click to upload, or <Kbd>Ctrl+V</Kbd> to paste a picture or a link to one
      </Dropzone>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
};
