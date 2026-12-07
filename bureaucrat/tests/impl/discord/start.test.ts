import { test, expect } from 'bun:test';
import { movePlanned, threadsToCreate } from '../../../impl/discord/games/start';

test('only the planned threads not yet made are created, once each', () => {
  expect(threadsToCreate(['Rules', 'Claims', 'Rules'], ['Claims'])).toEqual(['Rules']);
  // Reverse plan order, so the channel's newest-first list reads as planned.
  expect(threadsToCreate(['Actions', 'Claims', 'Nominations'], [])).toEqual(['Nominations', 'Claims', 'Actions']);
  expect(threadsToCreate(['Rules'], ['Rules'])).toEqual([]);
  expect(threadsToCreate([], [])).toEqual([]);
});

test('a planned thread moves one place and stops at either end', () => {
  const plan = ['A', 'B', 'C'];
  expect(movePlanned(plan, 1, -1)).toEqual(['B', 'A', 'C']);
  expect(movePlanned(plan, 1, 1)).toEqual(['A', 'C', 'B']);
  expect(movePlanned(plan, 0, -1)).toBe(plan);
  expect(movePlanned(plan, 2, 1)).toBe(plan);
  expect(movePlanned(plan, 5, -1)).toBe(plan);
});
