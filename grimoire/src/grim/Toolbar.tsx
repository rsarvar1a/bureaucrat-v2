import type { ReactNode } from 'react';
import { Kbd } from '../components/Controls';
import type { ActionId } from '../hotkeys/actions';
import { run } from '../hotkeys/run';
import { useGame, useGames } from '../store/games';
import { useKey } from '../store/hooks';
import { useSettings } from '../store/settings';
import { useUi, type Pane } from '../store/ui';

const Action = ({
  action,
  children,
  on,
  disabled,
}: {
  action: ActionId;
  children: ReactNode;
  on?: boolean;
  disabled?: boolean;
}) => {
  const key = useKey(action);
  return (
    <button className="tool" data-on={on || undefined} disabled={disabled} onClick={() => run(action)}>
      <span>{children}</span>
      <Kbd>{key}</Kbd>
    </button>
  );
};

const isOpen = (pane: Pane | null, kind: Pane['kind']) => pane?.kind === kind;

/** The bar along the top: the game, the five modes, and the rest. Every button is a hotkey's action. */
export const Toolbar = () => {
  const game = useGame();
  const pane = useUi((state) => state.pane);
  const panels = useSettings((state) => state.panels);
  const scriptTab = useSettings((state) => state.scriptTab);
  const canUndo = useGames((state) => (state.history[state.currentId]?.past.length ?? 0) > 0);
  const canRedo = useGames((state) => (state.history[state.currentId]?.future.length ?? 0) > 0);

  return (
    <nav className="toolbar">
      <div className="tools">
        <Action action="pane.games" on={isOpen(pane, 'games')}>
          <strong>{game.name}</strong>
        </Action>
      </div>
      <div className="tools modes">
        <Action action="pane.seats" on={isOpen(pane, 'seats')}>
          Seats
        </Action>
        <Action action="pane.script" on={isOpen(pane, 'script')}>
          Script
        </Action>
        <Action action="pane.npcs" on={isOpen(pane, 'npcs')}>
          Fabled
        </Action>
        <Action action="pane.selection" on={isOpen(pane, 'selection')}>
          Characters
        </Action>
        <Action action="pane.grimoire" on={pane === null}>
          Grimoire
        </Action>
      </div>
      <div className="tools">
        <Action action="panel.left" on={panels.left.open}>
          Bluffs
        </Action>
        <Action action="pane.night" on={panels.right.open && scriptTab === 'night'}>
          Night
        </Action>
        <Action action="pane.reference" on={panels.right.open && scriptTab === 'characters'}>
          Sheet
        </Action>
        <Action action="grim.toggle">{game.grimShown ? 'Hide' : 'Show'}</Action>
        <Action action="edit.undo" disabled={!canUndo}>
          Undo
        </Action>
        <Action action="edit.redo" disabled={!canRedo}>
          Redo
        </Action>
        <Action action="pane.settings" on={isOpen(pane, 'settings')}>
          Settings
        </Action>
      </div>
    </nav>
  );
};
