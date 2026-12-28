import { describe, expect, test } from 'bun:test';
import { boxLayout, columnsFor, searchGroups } from '../src/components/TokenBox';
import type { Character } from '../src/pack/types';

describe('columnsFor', () => {
  test('a group that fits is one row', () => {
    expect(columnsFor(4, 10)).toBe(4);
    expect(columnsFor(10, 10)).toBe(10);
  });

  test('a group that does not fit is split into rows as even as they come', () => {
    expect(columnsFor(11, 10)).toBe(6);
    expect(columnsFor(13, 10)).toBe(7);
    expect(columnsFor(21, 10)).toBe(7);
    expect(columnsFor(25, 10)).toBe(9);
  });
});

describe('boxLayout', () => {
  const WIDE = [894, 700] as const;

  test('a sparse box is one of big tokens, laid wider than tall', () => {
    const bluffs = boxLayout([5, 2], ...WIDE);
    expect(bluffs.columns).toEqual([5, 2]);
    expect(bluffs.size).toBe(124);
    expect(bluffs.width).toBeGreaterThan(bluffs.height);
  });

  test('a whole script is neither a strip nor a column', () => {
    const tb = boxLayout([13, 4, 4, 1], ...WIDE);
    expect(tb.columns).toEqual([7, 4, 4, 1]);
    expect(tb.width / tb.height).toBeGreaterThan(1);
    expect(tb.width / tb.height).toBeLessThan(2.2);
    expect(tb.width).toBeLessThanOrEqual(WIDE[0]);
    expect(tb.height).toBeLessThanOrEqual(WIDE[1]);
  });

  test('tokens shrink to fit before the box overflows, and never below the least', () => {
    const big = boxLayout([25, 8, 8, 4, 12], ...WIDE);
    expect(big.width).toBeLessThanOrEqual(WIDE[0]);
    expect(big.size).toBeGreaterThanOrEqual(60);
    const phone = boxLayout([13, 4, 4, 1], 330, 600);
    expect(phone.width).toBeLessThanOrEqual(330);
    expect(phone.size).toBeGreaterThanOrEqual(60);
  });

  test('one token, and none', () => {
    expect(boxLayout([1], ...WIDE).columns).toEqual([1]);
    expect(boxLayout([], ...WIDE).columns).toEqual([]);
  });
});

const c = (name: string): Character => ({ id: name.toLowerCase().replace(/ /g, ''), name, team: 't' });
const groups = [
  { team: 'a', characters: [c('Fortune Teller'), c('Chef'), c('Tea Lady')] },
  { team: 'b', characters: [c('Poisoner'), c('Fearmonger')] },
];

test('a search keeps the characters whose name has every word typed, in their groups', () => {
  const found = (query: string) => searchGroups(groups, query).map((group) => group.characters.map((x) => x.name));
  expect(found('')).toEqual([
    ['Fortune Teller', 'Chef', 'Tea Lady'],
    ['Poisoner', 'Fearmonger'],
  ]);
  expect(found('  ')).toEqual(found(''));
  expect(found('te')).toEqual([['Fortune Teller', 'Tea Lady'], []]);
  expect(found('TE for')).toEqual([['Fortune Teller'], []]);
  expect(found('ea')).toEqual([['Tea Lady'], ['Fearmonger']]);
  expect(found('zzz')).toEqual([[], []]);
});
