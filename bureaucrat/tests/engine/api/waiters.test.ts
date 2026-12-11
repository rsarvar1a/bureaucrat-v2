import { test, expect } from 'bun:test';
import { createWaiters } from '../../../engine/api/waiters';

const settled = async (promise: Promise<void>): Promise<boolean> =>
  Promise.race([promise.then(() => true), new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 5))]);

test('a held request is released when its topic is woken, and only then', async () => {
  const waiters = createWaiters();
  const held = waiters.hold('game', 'rook', 10_000, waiters.stamp('game'));
  expect(await settled(held)).toBe(false);

  waiters.wake('other');
  expect(await settled(held)).toBe(false);

  waiters.wake('game');
  expect(await settled(held)).toBe(true);
  expect(waiters.held('game')).toBe(0);
});

test('it is released when the time runs out', async () => {
  const waiters = createWaiters();
  await waiters.hold('game', 'rook', 5, waiters.stamp('game'));
  expect(waiters.held('game')).toBe(0);
});

test('something that arrived between the look and the wait is not slept through', async () => {
  const waiters = createWaiters();
  const seen = waiters.stamp('game');
  waiters.wake('game');
  expect(await settled(waiters.hold('game', 'rook', 10_000, seen))).toBe(true);
});

test('one holder waits once: asking again lets the earlier request go', async () => {
  const waiters = createWaiters();
  const first = waiters.hold('game', 'rook', 10_000, 0);
  const other = waiters.hold('game', 'tom', 10_000, 0);
  const second = waiters.hold('game', 'rook', 10_000, 0);

  expect(await settled(first)).toBe(true);
  expect(await settled(other)).toBe(false);
  expect(waiters.held('game')).toBe(2);
  waiters.wake('game');
  await Promise.all([other, second]);
});

test('an abandoned request stops waiting', async () => {
  const waiters = createWaiters();
  const gone = new AbortController();
  const held = waiters.hold('game', 'rook', 10_000, 0, gone.signal);
  gone.abort();
  expect(await settled(held)).toBe(true);
  expect(waiters.held('game')).toBe(0);
});
