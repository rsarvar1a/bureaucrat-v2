import type { Binding } from './bindings';

/**
 * Everything a key can do. This list is the only place an action is declared: the settings pane
 * draws its table from it, and `run.ts` must give every id something to do.
 */
export const ACTIONS = [
  { id: 'pane.seats', group: 'Panes', label: 'Seats', default: { code: 'Digit1' } },
  { id: 'pane.script', group: 'Panes', label: 'Script', default: { code: 'Digit2' } },
  { id: 'pane.npcs', group: 'Panes', label: 'Extras', default: { code: 'Digit3' } },
  { id: 'pane.selection', group: 'Panes', label: 'Character selection', default: { code: 'Digit4' } },
  { id: 'pane.grimoire', group: 'Panes', label: 'Grimoire (close everything)', default: { code: 'Digit5' } },
  { id: 'pane.reveal', group: 'Panes', label: 'Reveal', default: { code: 'Digit6' } },
  { id: 'sheet.characters', group: 'Panels', label: 'Sheet: characters', default: { code: 'KeyS' } },
  { id: 'sheet.first', group: 'Panels', label: 'Sheet: first night', default: { code: 'KeyF' } },
  { id: 'sheet.other', group: 'Panels', label: 'Sheet: other nights', default: { code: 'KeyO' } },
  { id: 'panel.extras', group: 'Panels', label: 'Extras panel', default: { code: 'KeyX' } },
  // The bluffs' panel: `left` from when it held the extras too, kept so a key bound to it still is.
  { id: 'panel.left', group: 'Panels', label: 'Bluffs panel', default: { code: 'KeyL' } },
  { id: 'panel.notes', group: 'Panels', label: 'Notes panel', default: { code: 'KeyN' } },
  { id: 'pane.bluffs', group: 'Panes', label: 'Bluffs', default: { code: 'KeyB' } },
  { id: 'pane.games', group: 'Panes', label: 'Library: games, scripts, rulepacks, themes', default: { code: 'KeyM' } },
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
  { id: 'reveal.result', group: 'Reveal', label: 'Game result', default: { code: 'KeyE' } },
] as const satisfies readonly { id: string; group: string; label: string; default: Binding | null }[];

export type ActionId = (typeof ACTIONS)[number]['id'];

/** The keys that only mean anything in the reveal. */
const REVEAL_ONLY: ReadonlySet<ActionId> = new Set(['reveal.result']);

/** The keys of the game that the reveal keeps: the modes, settings, closing a pane, and undoing. */
const REVEAL_KEEPS: ReadonlySet<ActionId> = new Set([
  'pane.seats',
  'pane.script',
  'pane.npcs',
  'pane.selection',
  'pane.grimoire',
  'pane.reveal',
  'pane.settings',
  'pane.close',
  'edit.undo',
  'edit.redo',
]);

/** Whether an action's key does anything: in the reveal only its own keys and the few it keeps, outside it all the rest. */
export const usable = (id: ActionId, reveal: boolean): boolean =>
  reveal ? REVEAL_ONLY.has(id) || REVEAL_KEEPS.has(id) : !REVEAL_ONLY.has(id);

/**
 * What of the page the rulepack in use has, that some actions are about: its bluff tray and its
 * extras tray, by what it calls them, a night order, and a setup table.
 */
export type Has = { bluffs: string | null; extras: string | null; night: boolean; setup: boolean };

const NEEDS: Partial<Record<ActionId, (has: Has) => boolean>> = {
  'pane.npcs': (has) => has.extras !== null,
  'pane.bluffs': (has) => has.bluffs !== null,
  'panel.extras': (has) => has.extras !== null,
  'panel.left': (has) => has.bluffs !== null,
  'sheet.first': (has) => has.night,
  'sheet.other': (has) => has.night,
  'night.badges': (has) => has.night,
  'selection.shuffle': (has) => has.setup,
};

/** Whether the rulepack in use has what an action is about. One it has not is not offered and its key does nothing. */
export const offered = (id: ActionId, has: Has): boolean => NEEDS[id]?.(has) ?? true;

const LABELS = Object.fromEntries(ACTIONS.map((action) => [action.id, action.label])) as Record<ActionId, string>;

/** What an action is called: the trays by the rulepack's own names for them. */
export const labelOf = (id: ActionId, has: Has): string => {
  if (id === 'pane.npcs' && has.extras) return has.extras;
  if (id === 'pane.bluffs' && has.bluffs) return has.bluffs;
  if (id === 'panel.extras' && has.extras) return `${has.extras} panel`;
  if (id === 'panel.left' && has.bluffs) return `${has.bluffs} panel`;
  return LABELS[id];
};

/**
 * The keys that still work while a game's rulepack is not in this browser: enough to fetch it, go
 * elsewhere, or load a game that carries its own (a file in Games, a gamestate in State).
 */
const GATE_KEEPS: ReadonlySet<ActionId> = new Set(['pane.games', 'pane.state', 'pane.settings', 'pane.close']);

export const keptAtGate = (id: ActionId): boolean => GATE_KEEPS.has(id);

/** Whether two actions are ever live at once, and so whether sharing a key is a clash. */
export const together = (a: ActionId, b: ActionId): boolean =>
  [true, false].some((reveal) => usable(a, reveal) && usable(b, reveal));
