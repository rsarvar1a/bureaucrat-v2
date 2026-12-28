import type { Game } from './types';

export { hasNight, nightSheet, wakeOrder, type NightSheet, type SheetEntry } from '@shared/sheet/night';

/** The characters held at the table, those in the extras tray included: who can wake tonight. */
export const heldIds = (game: Game): string[] => [
  ...new Set([...game.seats.map((seat) => seat.character).filter((id): id is string => !!id), ...game.npcs]),
];
