import { test, expect } from 'bun:test';
import { createLimiter } from '../../../engine/api/limit';

test('takes are allowed up to the limit, then refused with how long to wait', () => {
  let now = 0;
  const limiter = createLimiter(3, 60_000, () => now);
  expect([limiter.take('a'), limiter.take('a'), limiter.take('a')]).toEqual([null, null, null]);
  expect(limiter.take('a')).toBe(60);

  now = 45_500;
  expect(limiter.take('a')).toBe(15);
});

test('the window slides: a take is allowed again as the oldest falls out', () => {
  let now = 0;
  const limiter = createLimiter(2, 1000, () => now);
  limiter.take('a');
  now = 600;
  limiter.take('a');
  expect(limiter.take('a')).toBe(1);

  now = 1000;
  expect(limiter.take('a')).toBeNull();
  expect(limiter.take('a')).toBe(1);
});

test('a refused take is not counted, and keys are apart', () => {
  let now = 0;
  const limiter = createLimiter(1, 1000, () => now);
  limiter.take('a');
  for (let i = 0; i < 5; i += 1) limiter.take('a');
  expect(limiter.take('b')).toBeNull();

  now = 1000;
  expect(limiter.take('a')).toBeNull();
});
