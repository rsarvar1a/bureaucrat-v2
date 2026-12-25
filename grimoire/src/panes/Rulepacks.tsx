import { useEffect, useRef, useState, type ReactNode } from 'react';
import { setPack } from '../game/reduce';
import { packTitle, readPack, type PackInfo } from '../pack/revive';
import type { Rulepack } from '../pack/types';
import { apply, useGame } from '../store/games';
import { KINDS, saveFile } from '../store/save';
import { bundledPacks, fetchBundled, keyInUse, usePacks, type Bundled } from '../store/packs';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const detail = (info: PackInfo): string =>
  [info.author, plural(info.characters, 'character'), plural(info.scripts.length, 'script')]
    .filter(Boolean)
    .join(' · ');

/** The packs the site offers that this browser does not yet hold. */
export const useBundled = (): Bundled[] => {
  const [offered, setOffered] = useState<Bundled[]>([]);
  useEffect(() => {
    let live = true;
    void bundledPacks().then((packs) => live && setOffered(packs));
    return () => {
      live = false;
    };
  }, []);
  return offered;
};

/** Keeps a pack and says what came of it: the note to show, good or bad. */
export const keepPack = async (pack: Rulepack): Promise<{ error: boolean; text: string }> => {
  const kept = await usePacks.getState().install(pack);
  return kept
    ? { error: false, text: `Added ${packTitle(pack)}.` }
    : {
        error: true,
        text: `${packTitle(pack)} is here until this page is closed: this browser would not keep it.`,
      };
};

/** Reads a rulepack from the text of a file and keeps it. Answers the pack, or why not. */
export const importPack = async (
  text: string,
): Promise<{ pack: Rulepack | null; note: { error: boolean; text: string } }> => {
  const read = readPack(text);
  if (!read.ok) return { pack: null, note: { error: true, text: read.reason } };
  return { pack: read.pack, note: await keepPack(read.pack) };
};

/**
 * The rulepacks there are, and which one this game is of. A press on one makes the game a game of
 * it, which clears the table (Undo brings it back); a press on another printing of the pack the
 * game is already of only changes what it is drawn with, and the table stays as it is. The site's own packs that are not yet here
 * are listed after the rest and are fetched when pressed; a file brings any other.
 */
export const Rulepacks = ({
  onNote,
  needs,
  beside,
}: {
  onNote: (note: { error: boolean; text: string } | null) => void;
  /** The pack the game is waiting for: one added of another id is kept, and the game left as it is. */
  needs?: string;
  /** What goes in the row with the import button. */
  beside?: ReactNode;
}) => {
  const game = useGame();
  const installed = usePacks((state) => state.installed);
  const using = usePacks((state) => state.using);
  // The printing this game is drawn with, of however many there are of its pack.
  const current = keyInUse({ installed, using }, game.pack);
  const offered = useBundled();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const here = installed;
  // A pack added while the game waits for another is not what the game becomes: only a press on it is.
  const lay = (pack: Rulepack) => {
    if (needs && pack.id !== needs) {
      onNote({ error: true, text: `${packTitle(pack)} has been added; this game needs “${needs}”.` });
      return;
    }
    apply((g) => setPack(g, pack));
  };
  const have = new Set(here.map((info) => info.key));
  const more = offered.filter((info) => !have.has(info.key));

  const use = async (info: PackInfo) => {
    onNote(null);
    await usePacks.getState().use(info.key);
    const pack = usePacks.getState().loaded[info.id];
    // The same pack in another printing is the same game: `setPack` leaves it be.
    if (pack) apply((g) => setPack(g, pack));
  };

  const add = async (info: Bundled) => {
    setBusy(info.key);
    const pack = await fetchBundled(info);
    if (!pack) onNote({ error: true, text: `${packTitle(info)} could not be fetched.` });
    else {
      onNote(await keepPack(pack));
      lay(pack);
    }
    setBusy(null);
  };

  const take = async (file: File) => {
    setBusy('file');
    const { pack, note } = await importPack(await file.text());
    onNote(note);
    if (pack) lay(pack);
    setBusy(null);
  };

  // Asked where to save before the pack is read back, which for one with pictures takes a moment.
  const exportPack = async (info: PackInfo) => {
    let found = true;
    const saved = await saveFile(`${info.key.replace('~', '-')}.rulepack.json`, KINDS.rulepack, async () => {
      const pack = await usePacks.getState().file(info.key);
      found = pack !== null;
      return pack ? JSON.stringify(pack, null, 1) : '';
    });
    if (saved && !found) onNote({ error: true, text: 'That rulepack could not be read back.' });
  };

  return (
    <div className="packs">
      {here.map((info) => (
        <div key={info.key} className="pack-row" data-on={info.key === current || undefined}>
          <button className="pack-use" aria-pressed={info.key === current} onClick={() => void use(info)}>
            <strong>{packTitle(info)}</strong>
            <span className="muted">{detail(info)}</span>
          </button>
          <button className="ghost" title="Save this rulepack as a file" onClick={() => void exportPack(info)}>
            Export
          </button>
          {
            <button
              className={removing === info.key ? 'danger' : 'ghost'}
              title="Take this rulepack out of this browser"
              onBlur={() => setRemoving(null)}
              onClick={() => {
                if (removing !== info.key) return setRemoving(info.key);
                setRemoving(null);
                void usePacks.getState().remove(info.key);
              }}
            >
              {removing === info.key ? 'Remove it?' : 'Remove'}
            </button>
          }
        </div>
      ))}
      {more.map((info) => (
        <div key={info.key} className="pack-row" data-offered>
          <button className="pack-use" disabled={busy !== null} onClick={() => void add(info)}>
            <strong>{packTitle(info)}</strong>
            <span className="muted">{busy === info.key ? 'Fetching…' : `${detail(info)} · comes with this site`}</span>
          </button>
          <button className="ghost" disabled={busy !== null} onClick={() => void add(info)}>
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
          if (file) void take(file);
        }}
      />
    </div>
  );
};
