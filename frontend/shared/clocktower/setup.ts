export type SetupCounts = { townsfolk: number; outsider: number; minion: number; demon: number };

// Townsfolk, Outsiders, Minions, Demons for five to fifteen players.
const TABLE: Record<number, [number, number, number, number]> = {
  5: [3, 0, 1, 1],
  6: [3, 1, 1, 1],
  7: [5, 0, 1, 1],
  8: [5, 1, 1, 1],
  9: [5, 2, 1, 1],
  10: [7, 0, 2, 1],
  11: [7, 1, 2, 1],
  12: [7, 2, 2, 1],
  13: [9, 0, 3, 1],
  14: [9, 1, 3, 1],
  15: [9, 2, 3, 1],
};

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 15;

/**
 * The characters a table of this many players starts from, before any character changes the
 * setup. `players` leaves Travellers out; past fifteen the rest are Travellers, so the count is
 * held there, and under five there is no game to set up.
 */
export const setupCounts = (players: number): SetupCounts | null => {
  const row = TABLE[Math.min(Math.floor(players), MAX_PLAYERS)];
  if (!row) return null;
  const [townsfolk, outsider, minion, demon] = row;
  return { townsfolk, outsider, minion, demon };
};
