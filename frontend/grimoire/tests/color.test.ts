import { describe, expect, test } from 'bun:test';
import { hexToHsv, hsvToHex, parseHex } from '../src/game/color';

describe('colour', () => {
  test('a hex code is read however it is typed', () => {
    expect(parseHex('#AABBCC')).toBe('#aabbcc');
    expect(parseHex(' abc ')).toBe('#aabbcc');
    expect(parseHex('#12345')).toBeNull();
    expect(parseHex('red')).toBeNull();
  });

  test('the primaries are where they should be', () => {
    expect(hexToHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 });
    expect(hexToHsv('#00ff00')).toEqual({ h: 120, s: 1, v: 1 });
    expect(hexToHsv('#0000ff')).toEqual({ h: 240, s: 1, v: 1 });
    expect(hexToHsv('#808080')).toMatchObject({ h: 0, s: 0 });
    expect(hsvToHex({ h: 60, s: 1, v: 1 })).toBe('#ffff00');
    expect(hsvToHex({ h: 300, s: 0, v: 0 })).toBe('#000000');
  });

  test('every colour comes back from hue, saturation and value as it went in', () => {
    for (const hex of ['#8f3a1d', '#d9b45f', '#14101c', '#1f6fc4', '#ffffff', '#000000', '#7a4fb5', '#2fbf9a'])
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });
});
