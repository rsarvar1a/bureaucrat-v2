/** How wide each side panel is until it is dragged wider or narrower, and the bounds of that. */
export const PANEL_WIDTH = { extras: 196, bluffs: 196, right: 320, notes: 232 } as const;
export const MIN_PANEL_WIDTH = 150;
/** The least a panel is any use at: its header and a row of what it holds. */
export const MIN_PANEL_HEIGHT = 96;
/** The gap a panel keeps from the edges of the page, and from a panel docked above it. */
export const PANEL_GAP = 12;
export const STACK_GAP = 8;

/** A dragged width, held between the least a panel is any use at and what the page has room for. */
export const clampWidth = (width: number, room: number): number =>
  Math.round(Math.max(MIN_PANEL_WIDTH, Math.min(width, room - 2 * PANEL_GAP)));

/** A dragged height, held the same way: `room` is what there is below the panel's top, or above its foot. */
export const clampHeight = (height: number, room: number): number =>
  Math.round(Math.max(MIN_PANEL_HEIGHT, Math.min(height, room - PANEL_GAP)));

/** Where a panel docked under another begins: below it, whatever it is just now, a panel or a folded tab. */
export const topUnder = (above: number): number => PANEL_GAP + (above > 0 ? above + STACK_GAP : 0);
