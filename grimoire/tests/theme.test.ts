import { describe, expect, test } from 'bun:test';
import {
  customFrom,
  DEFAULTS,
  ELEMENTS,
  fontHref,
  fontName,
  isThemeImage,
  reviveTheme,
  themeFile,
  themeVars,
  freeName,
  reviveThemes,
  themeName,
  touched,
  triplet,
} from '../src/game/theme';

const PIXEL = 'data:image/png;base64,iVBORw0KGgo=';

describe("a theme of the user's own", () => {
  test('untouched, it sets nothing at all: it is its base', () => {
    expect(themeVars(customFrom('light'))).toEqual({});
    expect(themeVars(customFrom('dark'))).toEqual({});
    expect(touched(customFrom('dark'))).toBe(false);
  });

  test('every part has a starting colour in both bases', () => {
    for (const base of ['light', 'dark'] as const)
      for (const { key } of ELEMENTS) expect(DEFAULTS[base][key]).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('a colour sets its own property, and the ones drawn from it', () => {
    expect(triplet('#ff8000')).toBe('255 128 0');
    const vars = themeVars({
      ...customFrom('dark'),
      paneOpacity: 0.5,
      colors: { accent: '#ff8000', text: '#102030', panel: '#000000', evil: '#aa0000', bar: '#010203' },
    });
    expect(vars).toMatchObject({
      '--pane-alpha': '0.5',
      '--gold': '#ff8000',
      '--accent-line': 'rgb(255 128 0 / 0.5)',
      '--text': '#102030',
      '--fg': '16 32 48',
      '--line': 'rgb(16 32 48 / 0.22)',
      '--panel-rgb': '0 0 0',
      '--soft-rgb': '0 0 0',
      '--bar-rgb': '1 2 3',
      '--evil': '#aa0000',
    });
    expect(vars['--good']).toBeUndefined();
  });

  test('tokens and reminders take a colour, a picture, or both', () => {
    const vars = themeVars({
      ...customFrom('light'),
      colors: { token: '#112233', tokenInk: '#ffffff', reminder: '#445566', reminderInk: '#ffee00' },
      images: { token: PIXEL },
    });
    expect(vars['--token-face']).toContain('#112233');
    expect(vars['--reminder-face']).toContain('#445566');
    expect(vars['--ink']).toBe('#ffffff');
    expect(vars['--reminder-ink']).toBe('#ffee00');
    expect(vars['--token-image']).toBe(`url("${PIXEL}")`);
    expect(vars['--reminder-image']).toBeUndefined();
  });

  test("a font is named ahead of the grimoire's own, and fetched by that name", () => {
    const vars = themeVars({ ...customFrom('light'), fonts: { display: 'IM Fell English SC' } });
    expect(vars['--display']).toStartWith("'IM Fell English SC', Dumbledor");
    expect(vars['--body']).toBeUndefined();
    expect(fontHref('IM Fell English SC')).toBe(
      'https://fonts.googleapis.com/css2?family=IM+Fell+English+SC:wght@400;700&display=swap',
    );
    expect(fontHref('Pirata One', true)).toBe('https://fonts.googleapis.com/css2?family=Pirata+One&display=swap');
    expect(fontName('  EB   Garamond ')).toBe('EB Garamond');
    expect(fontName("x'; } body { display: none")).toBeNull();
    expect(fontName('')).toBeNull();
  });

  test('changing the base keeps every edit and moves only what was left alone', () => {
    const edited = { ...customFrom('light'), colors: { accent: '#ff8000' }, fonts: { body: 'Inter' } };
    const moved = { ...edited, base: 'dark' as const };
    expect(themeVars(moved)).toEqual(themeVars(edited));
    expect(touched(moved)).toBe(true);
  });

  test('a saved theme comes back as it went, pictures and all', () => {
    const theme = {
      base: 'dark' as const,
      paneOpacity: 0.6,
      colors: { bg: '#112233', good: '#abcdef' },
      images: { reminder: PIXEL },
      fonts: { display: 'Cinzel' },
    };
    expect(reviveTheme(JSON.parse(JSON.stringify(themeFile(theme))))).toEqual(theme);
  });

  test('a theme has a name, which goes into its file and is free among the others', () => {
    expect(themeFile(customFrom('dark'), 'Candlelight')).toMatchObject({ name: 'Candlelight', base: 'dark' });
    expect(themeFile(customFrom('dark'))).not.toHaveProperty('name');
    expect(themeName('  Blood   Moon ')).toBe('Blood Moon');
    expect(themeName('   ')).toBeNull();
    expect(themeName(7)).toBeNull();
    expect(themeName('x'.repeat(90))).toHaveLength(40);
    expect(freeName('New theme', ['My theme'])).toBe('New theme');
    expect(freeName('New theme', ['New theme', 'New theme 2'])).toBe('New theme 3');
  });

  test('the themes kept in the browser come back whole, without what is not one', () => {
    const kept = reviveThemes([
      { id: 'a', name: 'Candlelight', theme: { base: 'dark', colors: { bg: '#112233' } } },
      { id: 'a', name: 'Twice', theme: { base: 'light' } },
      { id: 'b', theme: { base: 'light' } },
      { id: 'c', name: 'Broken', theme: { base: 'sepia' } },
      'nonsense',
    ]);
    expect(kept.map((entry) => [entry.id, entry.name])).toEqual([
      ['a', 'Candlelight'],
      ['b', 'Untitled'],
    ]);
    expect(kept[0]!.theme).toEqual({ ...customFrom('dark'), colors: { bg: '#112233' } });
    expect(reviveThemes(undefined)).toEqual([]);
  });

  test('what is not a theme is refused, and what is not what it should be is dropped', () => {
    expect(reviveTheme(null)).toBeNull();
    expect(reviveTheme({ format: 'grimoire.state', base: 'light' })).toBeNull();
    expect(reviveTheme({ base: 'sepia' })).toBeNull();
    expect(
      reviveTheme({
        base: 'light',
        paneOpacity: 7,
        colors: { bg: 'url(javascript:1)', text: '#FFF', accent: '#AABBCC', nonsense: '#000000' },
        images: { token: 'https://example.com/a.png', reminder: 'data:image/svg+xml;base64,PHN2Zz4=' },
        fonts: { display: 'a"); @import url(evil', body: 42 },
      }),
    ).toEqual({ ...customFrom('light'), paneOpacity: 1, colors: { accent: '#aabbcc' } });
    expect(reviveTheme({ base: 'light', paneOpacity: 0 })!.paneOpacity).toBe(0.3);
    expect(reviveTheme({ base: 'dark' })).toEqual(customFrom('dark'));
    expect(isThemeImage(PIXEL)).toBe(true);
    expect(isThemeImage('data:image/png;base64,' + 'A'.repeat(700_000))).toBe(false);
  });
});
