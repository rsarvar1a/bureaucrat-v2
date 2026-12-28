// Everything a key can do. This list is the only place an action is declared: Settings draws its
// table from it, the toolbar reads its keys from it, and `run` gives every id something to do.

import { actionFor, bindingOf, effective, type Binding } from '@shared/hotkeys/bindings';
import { PANELS, PANEL_NAMES, type PanelId } from '../layout/model';
import { useLayout } from '../layout/store';
import { useLibrary } from '../library/store';
import { useSettings } from '../settings/store';
import { useStore } from '../store';

const key = (code: string, more: Omit<Binding, 'code'> = {}): Binding => ({ code, ...more });

export const ACTIONS = [
  { id: 'pane.actions', group: 'Panes', label: 'Actions', default: key('Slash') },
  { id: 'pane.actions.alt', group: 'Panes', label: 'Actions, from anywhere', default: key('KeyK', { mod: true }) },
  { id: 'pane.scenario', group: 'Panes', label: 'Library', default: key('KeyM') },
  { id: 'pane.settings', group: 'Panes', label: 'Settings', default: key('Comma') },
  ...PANELS.map((panel, n) => ({
    id: `panel.${panel}` as const,
    group: 'Panels',
    label: PANEL_NAMES[panel],
    default: key('Digit' + (n + 1)),
  })),
  { id: 'panels.hide', group: 'Panels', label: 'Hide or bring back the hide group', default: key('Backslash') },
  { id: 'step.back', group: 'Timeline', label: 'Back a step', default: key('ArrowLeft') },
  { id: 'step.forward', group: 'Timeline', label: 'Forward a step', default: key('ArrowRight') },
  { id: 'variation.previous', group: 'Timeline', label: 'Previous variation', default: key('ArrowUp') },
  { id: 'variation.next', group: 'Timeline', label: 'Next variation', default: key('ArrowDown') },
  { id: 'edit.undo', group: 'Timeline', label: 'Undo', default: key('KeyZ', { mod: true }) },
  { id: 'edit.redo', group: 'Timeline', label: 'Redo', default: key('KeyZ', { mod: true, shift: true }) },
  { id: 'edit.redo.alt', group: 'Timeline', label: 'Redo, the other way', default: key('KeyY', { mod: true }) },
] as const;

export type ActionId = (typeof ACTIONS)[number]['id'];
export const GROUPS = [...new Set(ACTIONS.map((action) => action.group))];
export const labelOf = (id: ActionId): string => ACTIONS.find((action) => action.id === id)!.label;

/** Two that go the same way may share a key: nothing is lost by it. */
const SAME: Partial<Record<ActionId, ActionId[]>> = {
  'step.back': ['edit.undo'],
  'step.forward': ['edit.redo', 'edit.redo.alt'],
  'edit.redo': ['edit.redo.alt'],
  'pane.actions': ['pane.actions.alt'],
};
export const together = (a: ActionId, b: ActionId): boolean => !SAME[a]?.includes(b) && !SAME[b]?.includes(a);

export const run = (id: ActionId): void => {
  const ui = useLayout.getState(),
    { move, selected } = useStore.getState();
  if (id === 'pane.actions' || id === 'pane.actions.alt') {
    if (ui.palette) ui.closePalette();
    else ui.openPalette(id === 'pane.actions' ? null : selected);
  } else if (id === 'pane.scenario') {
    useLibrary.getState().setTab('scenarios');
    ui.setPane(ui.pane === 'scenario' ? null : 'scenario');
  } else if (id === 'pane.settings') ui.setPane('settings');
  else if (id === 'panels.hide') ui.toggleHidden();
  else if (id === 'step.back' || id === 'edit.undo') move('undo');
  else if (id === 'step.forward' || id === 'edit.redo' || id === 'edit.redo.alt') move('redo');
  else if (id === 'variation.previous') move('previous');
  else if (id === 'variation.next') move('next');
  else ui.press(id.slice('panel.'.length) as PanelId);
};

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * What a key press does, if anything. A key typed into a field is that field's, and with a pane
 * open the page beneath is left alone: only the key that opens Actions from anywhere still answers.
 * Nothing fires while Settings waits for a key to bind.
 */
export const onKey = (event: KeyboardEvent): void => {
  const ui = useLayout.getState();
  if (event.isComposing || ui.capturing) return;
  const pressed = bindingOf(event);
  if (!pressed) return;
  const busy = typing(event.target) || ui.pane !== null || ui.palette !== null;
  const action = actionFor(
    effective(ACTIONS, useSettings.getState().bindings),
    pressed,
    (id) => !busy || id === 'pane.actions.alt',
  );
  if (!action) return;
  event.preventDefault();
  run(action);
};

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
