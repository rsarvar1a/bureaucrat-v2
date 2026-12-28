// The actions window: everything that can be done to the state at the cursor, laid out (`Actions`),
// under a box that searches it and the app's own commands as one list. It closes on each step unless
// told to stay.

import { useEffect, useMemo, useRef, useState } from 'react';
import { matches, stepCommands, typedCommands } from '../commands';
import { clockLabel, describe } from '../engine/mutate';
import { line } from '../engine/tree';
import { PANELS, PANEL_NAMES, isShown } from '../layout/model';
import { useLayout } from '../layout/store';
import { scriptOf } from '../pack/script';
import { characterOf } from '../pack/types';
import { useStore } from '../store';
import { Actions } from './Actions';
import { Art } from './Art';
import { Check } from './Controls';
import { Modal } from './Modal';
import { openLibrary } from '../library/store';

type Entry = {
  id: string;
  group: string;
  label: string;
  art: string | null;
  about: string[];
  words: string;
  run: () => void;
};
const LIMIT = 80;
const KEEP_KEY = 'feynmann.actions.keep';

/** Mounted afresh each time it opens or its scope changes, so nothing typed before is left in it. */
export const Palette = () => {
  const palette = useLayout((s) => s.palette);
  return palette ? <Open /> : null;
};

const Open = () => {
  const close = useLayout((s) => s.closePalette),
    layout = useLayout((s) => s.layout);
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    play = useStore((s) => s.play),
    refusal = useStore((s) => s.refusal),
    goto = useStore((s) => s.goto),
    move = useStore((s) => s.move);
  const inserting = useStore((s) => s.inserting),
    setInserting = useStore((s) => s.setInserting);
  const [query, setQuery] = useState(''),
    [index, setIndex] = useState(0),
    [keep, setKeep] = useState(() => localStorage.getItem(KEEP_KEY) === 'yes'),
    list = useRef<HTMLDivElement>(null);
  const world = at(tree, tree.cursor);
  const characters = useMemo(() => {
    const listed = scriptOf(pack, tree.script)
      .characters.map((c) => c.id)
      .filter((id) => characterOf(pack, id));
    return listed.length > 0 ? listed : pack.characters.map((c) => c.id);
  }, [pack, tree.script]);
  const steps = useMemo(() => stepCommands(world, pack, characters), [world, pack, characters]);

  const entries = useMemo((): Entry[] => {
    const typed = typedCommands(world, pack, characters, query);
    if (typed.length > 0) return typed.slice(0, LIMIT).map((c) => ({ ...c, run: () => play(c.mutation) }));
    const own: Entry[] = steps.map((c) => ({ ...c, run: () => play(c.mutation) }));
    const app = (id: string, group: string, label: string, words: string, run: () => void): Entry => ({
      id,
      group,
      label,
      art: null,
      about: [],
      words,
      run,
    });
    const { press, toggleHidden, setPane } = useLayout.getState();
    const ids = line(tree);
    const view: Entry[] = [
      app('undo', 'Timeline', 'Undo: back one step', 'undo back previous', () => move('undo')),
      app('redo', 'Timeline', 'Redo: forward one step', 'redo forward next', () => move('redo')),
      app(
        'insert',
        'Timeline',
        inserting ? 'Stop inserting steps here' : 'Insert steps here, before what follows',
        'insert backfill between',
        () => setInserting(!inserting),
      ),
      ...PANELS.map((panel, n) =>
        app(
          'panel' + panel,
          'Layout',
          (isShown(layout, panel) ? 'Hide ' : 'Show ') + PANEL_NAMES[panel],
          'panel dock toggle open close ' + (n + 1),
          () => press(panel),
        ),
      ),
      app(
        'hide',
        'Layout',
        layout.hidden ? 'Bring back the hidden panels' : 'Hide the panels of the hide group',
        'hide group focus timeline panels',
        toggleHidden,
      ),
      app('scenario', 'Library', 'Scenarios…', 'library new save open import export folder grimoire file', () =>
        openLibrary('scenarios'),
      ),
      app('scripts', 'Library', 'Scripts…', 'library script kept load import export folder', () =>
        openLibrary('scripts'),
      ),
      app('packs', 'Library', 'Rulepacks…', 'library rulepack pack game import add update remove', () =>
        openLibrary('packs'),
      ),
      app('themes', 'Library', 'Themes…', 'library theme colours fonts edit import export', () =>
        openLibrary('themes'),
      ),
      app('settings', 'Settings', 'Settings…', 'settings theme layout docks arrange hotkeys keys', () =>
        setPane('settings'),
      ),
      ...ids.slice(1).map((id, n) => {
        const node = tree.nodes[id]!;
        return app(
          'goto' + id,
          'Go to',
          n + 1 + '. ' + describe(at(tree, node.parent!), node.mutation!, pack),
          'go to step jump ' + (n + 1),
          () => goto(id),
        );
      }),
    ];
    return [...own, ...view].filter((c) => matches(c, query)).slice(0, LIMIT);
  }, [steps, query, world, pack, characters, play, layout, tree, at, goto, move, inserting, setInserting]);

  const picked = Math.min(index, Math.max(0, entries.length - 1));
  useEffect(() => {
    list.current?.querySelector('[data-picked]')?.scrollIntoView({ block: 'nearest' });
  }, [picked, entries]);

  const run = (entry: Entry | undefined, stay: boolean) => {
    if (!entry) return;
    entry.run();
    if (stay || keep) setQuery('');
    else close();
  };
  const searching = query.trim() !== '';
  return (
    <Modal
      label="Actions"
      kind="actions"
      size="wide"
      close={close}
      head={
        <div className="palette-ask">
          <input
            autoFocus
            value={query}
            placeholder="Search"
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (!searching) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIndex(Math.min(entries.length - 1, picked + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex(Math.max(0, picked - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                run(entries[picked], e.shiftKey);
              }
            }}
          />
          <Check
            checked={inserting}
            onChange={setInserting}
            title="Steps go in before what follows the cursor, rather than starting a variation"
          >
            Insert here
          </Check>
          <Check
            role="keep"
            checked={keep}
            title="Stay open after each step, to enter several"
            onChange={(on) => {
              localStorage.setItem(KEEP_KEY, on ? 'yes' : 'no');
              setKeep(on);
            }}
          >
            Keep open
          </Check>
        </div>
      }
      footer={
        <>
          {refusal ? (
            <span className="last error small" data-role="refusal" title={refusal}>
              {refusal}
            </span>
          ) : (
            <span className="last muted small" title={world.log.join('\n')}>
              {clockLabel(world)} · {world.log.join(' ') || 'Nothing has happened yet.'}
            </span>
          )}
        </>
      }
    >
      {searching ? (
        <div className="palette-list" ref={list}>
          {entries.length === 0 && <p className="muted small">Nothing here does that.</p>}
          {entries.map((entry, n) => (
            <button
              key={entry.id}
              className="palette-item"
              data-picked={n === picked || undefined}
              onPointerMove={() => setIndex(n)}
              onClick={(e) => run(entry, e.shiftKey)}
            >
              <Art pack={pack} id={entry.art} size={20} />
              <span className="what">{entry.label}</span>
              <span className="muted small">{entry.group}</span>
            </button>
          ))}
        </div>
      ) : (
        <Actions done={keep ? undefined : close} />
      )}
    </Modal>
  );
};
