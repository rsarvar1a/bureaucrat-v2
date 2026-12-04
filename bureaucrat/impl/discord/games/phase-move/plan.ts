/**
 * What the phase the game is in means for its whispers. Every answer is read
 * off where the game stands now, never off the move that got it there, so
 * settling twice, or again after a restart, arrives at the same place.
 */

export type PhaseLike = { phase: 'night' | 'day'; on: number };

export type Fate = 'keep' | 'carry' | 'close';

/**
 * A night closes everything. By day, today's whispers stay; one from another
 * day (the game went from day to day with no night between) closes, unless it
 * is two neighbours' standing whisper, which is carried into today as it is,
 * its thread never locked and unlocked again.
 */
export const whisperFate = (
  now: PhaseLike,
  whisper: { day: number; free: boolean; state: string },
  standing: boolean,
): Fate => {
  if (now.phase === 'night') return 'close';
  if (whisper.day === now.on) return 'keep';
  return whisper.free && whisper.state === 'accepted' && standing ? 'carry' : 'close';
};

/**
 * Whether a whisper thread should be locked: always by night or once the
 * game is over; by day unless a whisper is open in it or it is two
 * neighbours' standing thread.
 */
export const threadLocked = (running: boolean, now: PhaseLike, open: boolean, standing: boolean): boolean =>
  !running || now.phase === 'night' || !(open || standing);

/** Whether a move began a day: the neighbours without a whisper open get a fresh one. */
export const dayBegan = (before: PhaseLike | null | undefined, after: PhaseLike): boolean =>
  after.phase === 'day' && !(before && before.phase === 'day' && before.on === after.on);
