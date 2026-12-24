import type { Binding } from './bindings';

/**
 * Everything a key can do. This list is the only place an action is declared: the settings pane
 * draws its table from it, and `run.ts` must give every id something to do.
 */
export const ACTIONS = [
  { id: 'pane.seats', group: 'Panes', label: 'Seats', default: { code: 'Digit1' } },
  { id: 'pane.script', group: 'Panes', label: 'Script', default: { code: 'Digit2' } },
  { id: 'pane.npcs', group: 'Panes', label: 'Fabled & Loric', default: { code: 'Digit3' } },
  { id: 'pane.selection', group: 'Panes', label: 'Character selection', default: { code: 'Digit4' } },
  { id: 'pane.grimoire', group: 'Panes', label: 'Grimoire (close everything)', default: { code: 'Digit5' } },
  { id: 'sheet.characters', group: 'Panels', label: 'Sheet: characters', default: { code: 'KeyS' } },
  { id: 'sheet.first', group: 'Panels', label: 'Sheet: first night', default: { code: 'KeyF' } },
  { id: 'sheet.other', group: 'Panels', label: 'Sheet: other nights', default: { code: 'KeyO' } },
  { id: 'panel.left', group: 'Panels', label: 'Bluffs, Fabled & Loric panel', default: { code: 'KeyL' } },
  { id: 'panel.notes', group: 'Panels', label: 'Notes panel', default: { code: 'KeyN' } },
  { id: 'pane.bluffs', group: 'Panes', label: 'Demon bluffs', default: { code: 'KeyB' } },
  { id: 'pane.games', group: 'Panes', label: 'Games', default: { code: 'KeyM' } },
  { id: 'pane.state', group: 'Panes', label: 'Gamestate: copy or load', default: { code: 'KeyE' } },
  { id: 'pane.settings', group: 'Panes', label: 'Settings', default: { code: 'Comma' } },
  { id: 'pane.close', group: 'Panes', label: 'Close the open pane', default: { code: 'Escape' } },
  { id: 'grim.toggle', group: 'Grimoire', label: 'Show or hide the grimoire', default: { code: 'KeyG' } },
  { id: 'grim.clear', group: 'Grimoire', label: 'Clear the grimoire', default: { code: 'KeyC' } },
  { id: 'night.badges', group: 'Grimoire', label: 'Show or hide the night order numbers', default: { code: 'KeyP' } },
  { id: 'seat.add', group: 'Grimoire', label: 'Add a seat', default: { code: 'KeyA' } },
  { id: 'selection.shuffle', group: 'Character selection', label: 'Shuffle', default: { code: 'KeyR' } },
  { id: 'selection.assign', group: 'Character selection', label: 'Assign', default: { code: 'KeyD' } },
  { id: 'edit.undo', group: 'Editing', label: 'Undo', default: { code: 'KeyZ', mod: true } },
  { id: 'edit.redo', group: 'Editing', label: 'Redo', default: { code: 'KeyZ', mod: true, shift: true } },
] as const satisfies readonly { id: string; group: string; label: string; default: Binding | null }[];

export type ActionId = (typeof ACTIONS)[number]['id'];
