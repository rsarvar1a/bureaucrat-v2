import type { GrimoireState } from '@clocktower/state';
import { reviveGame } from './reduce';
import type { Game } from './types';

/**
 * A game as it is handed from one grimoire to another, or to the bot and back: the table and
 * what goes with it, and nothing of where it was kept (its id, its dates, whether it was hidden).
 */
export type GameState = GrimoireState;

export const stateOf = (game: Game): GameState => {
  const { name, pack, script, seats, npcs, bluffs, bag, notes, night } = game;
  // A picture kept in this browser stays here; one at an address is only its address.
  const background = game.background?.kind === 'url' ? game.background : null;
  return {
    format: 'grimoire.state',
    version: 1,
    game: { name, pack, script, seats, npcs, bluffs, bag, notes, background, night },
  };
};

/**
 * The game on the table with a state laid over it: the table becomes the state's, and the game
 * stays the one it was (its id, its name, its place among the others). A whole exported game is
 * read as a state too. Null if `raw` is neither.
 */
export const loadState = (current: Game, raw: unknown): Game | null => {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as { format?: unknown; game?: unknown };
  const body = record.format === 'grimoire.state' ? record.game : raw;
  if (!body || typeof body !== 'object' || !Array.isArray((body as { seats?: unknown }).seats)) return null;
  const revived = reviveGame({ ...body, id: current.id });
  if (!revived) return null;
  const { id, name, createdAt, grimShown } = current;
  // A state never carries a kept picture, so the one this game has is not lost to a load.
  return { ...revived, id, name, createdAt, grimShown, background: revived.background ?? current.background };
};
