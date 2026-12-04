import { test, expect } from 'bun:test';
import { advance, claimMove, leftoverOf, moveOf, releaseMove } from '../../../../impl/discord/games/phase-move/moving';
import { dayBegan, threadLocked, whisperFate } from '../../../../impl/discord/games/phase-move/plan';

const night = (on: number) => ({ phase: 'night' as const, on });
const day = (on: number) => ({ phase: 'day' as const, on });
const whisper = (over: Partial<{ day: number; free: boolean; state: string }> = {}) => ({
  day: 2,
  free: false,
  state: 'accepted',
  ...over,
});

test("a night closes every whisper, the neighbours' included", () => {
  expect(whisperFate(night(3), whisper(), false)).toBe('close');
  expect(whisperFate(night(3), whisper({ free: true }), true)).toBe('close');
  expect(whisperFate(night(3), whisper({ state: 'pending' }), false)).toBe('close');
});

test("today's whispers are left alone, so settling again changes nothing", () => {
  expect(whisperFate(day(2), whisper(), false)).toBe('keep');
  expect(whisperFate(day(2), whisper({ state: 'pending' }), false)).toBe('keep');
  expect(whisperFate(day(2), whisper({ free: true }), true)).toBe('keep');
});

test('a day straight after a day carries the neighbours and closes the rest', () => {
  expect(whisperFate(day(3), whisper({ free: true }), true)).toBe('carry');
  expect(whisperFate(day(3), whisper(), false)).toBe('close');
  // Two neighbours who paid for theirs: it was yesterday's, and it is over.
  expect(whisperFate(day(3), whisper(), true)).toBe('close');
  expect(whisperFate(day(3), whisper({ state: 'pending' }), true)).toBe('close');
  // Reseated apart, or the rule turned off, since it opened.
  expect(whisperFate(day(3), whisper({ free: true }), false)).toBe('close');
  // Backwards is the same: Day 3 to Day 2.
  expect(whisperFate(day(1), whisper({ free: true }), true)).toBe('carry');
  expect(whisperFate(day(1), whisper(), false)).toBe('close');
});

test('a thread is locked by night and once the game is over, whatever is in it', () => {
  expect(threadLocked(true, night(2), true, true)).toBe(true);
  expect(threadLocked(false, day(2), true, true)).toBe(true);
});

test('by day a thread is open for an open whisper or two standing neighbours', () => {
  expect(threadLocked(true, day(2), true, false)).toBe(false);
  expect(threadLocked(true, day(2), false, true)).toBe(false);
  expect(threadLocked(true, day(2), false, false)).toBe(true);
});

test('a day begins on any arrival at a day from somewhere else', () => {
  expect(dayBegan(night(2), day(2))).toBe(true);
  expect(dayBegan(day(1), day(2))).toBe(true);
  expect(dayBegan(day(3), day(2))).toBe(true);
  expect(dayBegan(null, day(1))).toBe(true);
  expect(dayBegan(day(2), day(2))).toBe(false);
  expect(dayBegan(day(2), night(3))).toBe(false);
});

test('one move per game at a time; another game is not held up', () => {
  expect(claimMove('a', day(2))).not.toBeNull();
  expect(claimMove('a', night(3))).toBeNull();
  expect(claimMove('b', night(3))).not.toBeNull();
  expect(moveOf('a')?.to).toEqual(day(2));

  advance('a', 'threads', 3, 12);
  expect(moveOf('a')).toMatchObject({ step: 'threads', done: 3, total: 12 });

  releaseMove('a', 0);
  releaseMove('b', 0);
  expect(moveOf('a')).toBeUndefined();
  expect(claimMove('a', night(3))).not.toBeNull();
  releaseMove('a', 0);
});

test('what a move could not do is remembered until a later one does it', () => {
  claimMove('c', day(2));
  releaseMove('c', 2);
  expect(leftoverOf('c')).toBe(2);

  claimMove('c', day(2));
  releaseMove('c', 0);
  expect(leftoverOf('c')).toBe(0);
});
