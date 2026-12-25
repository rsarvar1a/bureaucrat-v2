import { describe, expect, test } from 'bun:test';
import { PRESETS, withPresets } from '../src/game/presets';
import { customFrom, ELEMENTS, reviveThemes } from '../src/game/theme';

/** How far apart two colours are in lightness, as WCAG reckons contrast. */
const contrast = (one: string, two: string): number => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255;
      return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [high, low] = [light(one), light(two)].sort((a, b) => b - a) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

describe('the themes to begin with', () => {
  test('each is a whole theme under its own name and id', () => {
    expect(new Set(PRESETS.map((entry) => entry.id)).size).toBe(PRESETS.length);
    expect(new Set(PRESETS.map((entry) => entry.name)).size).toBe(PRESETS.length);
    // Read back as the browser would keep them, nothing is dropped: every colour is one.
    expect(reviveThemes(JSON.parse(JSON.stringify(PRESETS)))).toEqual(PRESETS);
    // The finer parts are left to the base, which draws each see-through over whatever the preset made of its surface.
    const left = new Set(['well', 'field', 'tip', 'kbd', 'backdrop', 'line', 'danger']);
    const painted = ELEMENTS.filter((element) => element.group !== 'Tokens' && !left.has(element.key)).map(
      (element) => element.key,
    );
    for (const { theme } of PRESETS) expect(Object.keys(theme.colors).sort()).toEqual([...painted].sort());
  });

  test('each can be read: its text on its panels and page, and the words on its accent', () => {
    for (const { name, theme } of PRESETS) {
      const { bg, panel, text, muted, accent, onAccent } = theme.colors;
      expect([name, contrast(text!, panel!) >= 4.5]).toEqual([name, true]);
      expect([name, contrast(text!, bg!) >= 4.5]).toEqual([name, true]);
      expect([name, contrast(muted!, panel!) >= 2.4]).toEqual([name, true]);
      // A button's label is bold and large enough for the lower bar; Solarized's own blue sits just above it.
      expect([name, contrast(onAccent!, accent!) >= 3]).toEqual([name, true]);
    }
  });

  test('they are added once, after what is already there', () => {
    const mine = [{ id: 'first', name: 'My theme', theme: customFrom('light') }];
    const seeded = withPresets(mine);
    expect(seeded[0]).toBe(mine[0]!);
    expect(seeded).toHaveLength(PRESETS.length + 1);
    expect(withPresets(seeded)).toHaveLength(PRESETS.length + 1);
  });
});
