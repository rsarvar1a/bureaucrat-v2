import { test, expect } from 'bun:test';
import { ofKinds, parseKinds } from '../../../../impl/discord/games/stats/kinds';

const rows = [{ member: 7n }, { member: 553678340817551391n }, { member: 4194303n }];

test('rows are kept by whether a person or a bot is behind them', () => {
  expect(ofKinds(rows, ['human'])).toEqual([{ member: 553678340817551391n }]);
  expect(ofKinds(rows, ['bot'])).toEqual([{ member: 7n }, { member: 4194303n }]);
  expect(ofKinds(rows, ['human', 'bot'])).toBe(rows);
});

test('a choice of no kinds, or of nonsense, is both', () => {
  expect(parseKinds(['bot'])).toEqual(['bot']);
  expect(parseKinds(['Player', 'human'])).toEqual(['human']);
  expect(parseKinds([])).toEqual(['human', 'bot']);
  expect(parseKinds(undefined)).toEqual(['human', 'bot']);
});
