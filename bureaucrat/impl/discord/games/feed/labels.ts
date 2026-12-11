/**
 * Raised by a change no view repaints for but a bot should hear of (an
 * invitation made or answered). It begins as every label of the game does,
 * which is all `reconcile` listens for; no view subscribes to it.
 */
export const feedTouched = (game: string): string => `game::${game}::feed`;
