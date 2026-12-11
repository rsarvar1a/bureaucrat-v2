import { test, expect } from 'bun:test';
import { isVirtual, VIRTUAL_LIMIT } from '../../utilities/virtual';

test('a bot member id is below anything Discord issues', () => {
  expect(isVirtual(1n)).toBe(true);
  expect(isVirtual(VIRTUAL_LIMIT - 1n)).toBe(true);
  expect(isVirtual(VIRTUAL_LIMIT)).toBe(false);
  // The first snowflake Discord could have issued, one millisecond into its epoch.
  expect(isVirtual(1n << 22n)).toBe(false);
  expect(isVirtual(175928847299117063n)).toBe(false);
});

test('zero and the negatives a lead swap passes through are nobody', () => {
  expect(isVirtual(0n)).toBe(false);
  expect(isVirtual(-5n)).toBe(false);
});
