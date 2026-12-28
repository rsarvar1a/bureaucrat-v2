import { describe, expect, test } from 'bun:test';
import { finishedName, isSeveral, moved, reorderTo, splitNames, typedName } from '../src/game/names';

describe('names', () => {
  test('spaces may be typed, other whitespace may not', () => {
    expect(typedName('Mary Ann')).toBe('Mary Ann');
    expect(typedName('Mary\tAnn\n')).toBe('MaryAnn');
    expect(typedName('a' + String.fromCharCode(160) + 'b')).toBe('ab');
    expect(typedName('trailing ')).toBe('trailing ');
  });

  test('a finished name is trimmed and closed up', () => {
    expect(finishedName('  Mary   Ann ')).toBe('Mary Ann');
    expect(finishedName('   ')).toBe('');
  });

  test('a pasted list is split; a pasted name is not', () => {
    expect(isSeveral('Mary Ann')).toBe(false);
    expect(isSeveral('Ada, Ben')).toBe(true);
    expect(isSeveral('Ada\nBen')).toBe(true);
    expect(splitNames('Ada, Ben\n\n Cy Dee ;Eli\t')).toEqual(['Ada', 'Ben', 'Cy Dee', 'Eli']);
  });

  test('moving an item', () => {
    expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moved(['a', 'b'], 0, 9)).toEqual(['b', 'a']);
    expect(moved(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
  });
});

describe('dragging a bubble', () => {
  const line = (top: number, ...edges: [number, number][]) =>
    edges.map(([left, right]) => ({ left, right, top, bottom: top + 30 }));
  // Two lines: a narrow, a wide and a narrow bubble, then two more beneath.
  const boxes = [...line(0, [0, 50], [60, 260], [270, 320]), ...line(40, [0, 80], [90, 170])];

  test('nothing moves over itself or over nothing', () => {
    expect(reorderTo(boxes, 0, { x: 25, y: 15 })).toBeNull();
    expect(reorderTo(boxes, 0, { x: 500, y: 15 })).toBeNull();
  });

  test('on its own line it moves once past the middle of the other', () => {
    expect(reorderTo(boxes, 0, { x: 100, y: 15 })).toBeNull();
    expect(reorderTo(boxes, 0, { x: 200, y: 15 })).toBe(1);
    expect(reorderTo(boxes, 2, { x: 200, y: 15 })).toBeNull();
    expect(reorderTo(boxes, 2, { x: 100, y: 15 })).toBe(1);
  });

  test('onto another line it takes the place it is over', () => {
    expect(reorderTo(boxes, 0, { x: 100, y: 55 })).toBe(4);
    expect(reorderTo(boxes, 4, { x: 10, y: 15 })).toBe(0);
  });
});
