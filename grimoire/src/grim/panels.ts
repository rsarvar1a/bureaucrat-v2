/** How wide each side panel is until it is dragged wider or narrower, and the bounds of that. */
export const PANEL_WIDTH = { left: 196, right: 320, notes: 232 } as const;
export const MIN_PANEL_WIDTH = 150;
/** The gap a panel keeps from the edges of the page. */
export const PANEL_GAP = 12;

/** A dragged width, held between the least a panel is any use at and what the page has room for. */
export const clampWidth = (width: number, room: number): number =>
  Math.round(Math.max(MIN_PANEL_WIDTH, Math.min(width, room - 2 * PANEL_GAP)));
