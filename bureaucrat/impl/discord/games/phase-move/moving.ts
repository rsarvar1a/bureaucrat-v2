import type { PhaseLike } from './plan';

/**
 * The phase change each game has in flight, in this process. One at a time:
 * the Phases window claims the game before it starts, shows the claim while
 * it runs, and refuses every other press until it is released. What is lost
 * with the process is made good at startup, which settles every running game.
 */

export type Step = 'rows' | 'nominations' | 'whispers' | 'neighbours' | 'threads' | 'voices';

export type Move = { to: PhaseLike; step: Step; done: number; total: number };

const moves = new Map<string, Move>();
/** How many changes the last settle of a game could not make; absent when it made them all. */
const leftovers = new Map<string, number>();

/** Null when the game already has one in flight. Synchronous, so two presses cannot both win. */
export const claimMove = (gameId: string, to: PhaseLike): Move | null => {
  if (moves.has(gameId)) return null;
  const move: Move = { to, step: 'rows', done: 0, total: 0 };
  moves.set(gameId, move);
  return move;
};

export const moveOf = (gameId: string): Move | undefined => moves.get(gameId);

export const advance = (gameId: string, step: Step, done = 0, total = 0): void => {
  const move = moves.get(gameId);
  if (move) Object.assign(move, { step, done, total });
};

/** `failed` is how many changes did not go through; a move that threw counts as one. */
export const releaseMove = (gameId: string, failed: number): void => {
  moves.delete(gameId);
  if (failed > 0) leftovers.set(gameId, failed);
  else leftovers.delete(gameId);
};

export const leftoverOf = (gameId: string): number => leftovers.get(gameId) ?? 0;
