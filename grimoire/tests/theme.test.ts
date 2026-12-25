import { describe, expect, test } from 'bun:test';
import {
  MAX_CSS_CHARS,
  colorOf,
  customFrom,
  DEFAULTS,
  dimmed,
  ELEMENTS,
  fontHref,
  fontName,
  isThemeImage,
  reviveTheme,
  themeFile,
  themeVars,
  tie,
  tieable,
  freeName,
  reviveThemes,
  themeName,
  touched,
  triplet,
} from '../src/game/theme';

const PIXEL = 'data:image/png;base64,iVBORw0KGgo=';

describe('tying one colour to another', () => {
  test('a tied part is drawn as what it follows, and follows it when that changes', () => {
    const tied = tie({ ...customFrom('light'), colors: { reveal: '#102030' } }, 'reveal', 'bg');
    expect(tied.links).toEqual({ reveal: 'bg' });
    // It keeps no colour of its own, and with nothing set it is the base's.
    expect(tied.colors).toEqual({});
    expect(colorOf(tied, 'reveal')).toBe(DEFAULTS.light.bg);
    expect(themeVars(tied)).toEqual({ '--reveal-bg': DEFAULTS.light.bg });
    const moved = { ...tied, colors: { bg: '#445566' } };
    expect(themeVars(moved)).toMatchObject({ '--bg': '#445566', '--reveal-bg': '#445566' });
    expect(colorOf({ ...moved, base: 'dark', colors: {} }, 'reveal')).toBe(DEFAULTS.dark.bg);
    expect(touched(tied)).toBe(true);
  });

  test('ties follow one another, and none may close a circle', () => {
    let theme = tie(customFrom('dark'), 'reveal', 'bar');
    theme = tie(theme, 'bar', 'bg');
    theme = { ...theme, colors: { bg: '#010203' } };
    expect(colorOf(theme, 'reveal')).toBe('#010203');
    expect(tieable(theme, 'bg')).not.toContain('bar');
    expect(tieable(theme, 'bg')).not.toContain('reveal');
    expect(tieable(theme, 'bg')).toContain('panel');
    expect(tie(theme, 'bg', 'reveal')).toBe(theme);
    expect(tie(theme, 'bg', 'bg')).toBe(theme);
    expect(tie(theme, 'reveal', null).links).toEqual({ bar: 'bg' });
  });

  test('ties are saved with the theme and read back, junk and circles dropped', () => {
    const theme = tie(customFrom('light'), 'reveal', 'bg');
    expect(reviveTheme(JSON.parse(JSON.stringify(themeFile(theme, 'Tied'))))).toEqual(theme);
    expect(reviveTheme({ base: 'light', links: { reveal: 'nothing', nothing: 'bg', bg: 7 } })!.links).toEqual({});
    const round = reviveTheme({ base: 'light', links: { bg: 'bar', bar: 'bg' } })!;
    expect(Object.keys(round.links)).toHaveLength(1);
    expect(reviveTheme({ base: 'dark' })!.links).toEqual({});
  });
});

describe('modals and notes have colours of their own', () => {
  test('each sets its own property and leaves its old partner alone', () => {
    expect(themeVars({ ...customFrom('light'), colors: { modal: '#010203', note: '#040506' } })).toEqual({
      '--modal-rgb': '1 2 3',
      '--note': '#040506',
    });
    const vars = themeVars({ ...customFrom('dark'), colors: { panel: '#101010', plate: '#202020' } });
    expect(vars).not.toHaveProperty('--modal-rgb');
    expect(vars).not.toHaveProperty('--note');
    for (const base of ['light', 'dark'] as const) {
      expect(DEFAULTS[base].modal).toBe(DEFAULTS[base].panel);
      expect(DEFAULTS[base].note).toBe(DEFAULTS[base].plate);
    }
  });

  test('a theme from before they were split keeps them together, by a tie', () => {
    const old = reviveTheme({ base: 'dark', colors: { panel: '#101010', plate: '#202020', bg: '#000000' } })!;
    expect(old.links).toEqual({ modal: 'panel', note: 'plate' });
    expect(themeVars(old)).toMatchObject({ '--modal-rgb': '16 16 16', '--note': '#202020' });
    // One that never touched them is left as it was, and one saved since is read as it says.
    expect(reviveTheme({ base: 'dark', colors: { bg: '#000000' } })!.links).toEqual({});
    expect(reviveTheme({ base: 'dark', colors: { panel: '#101010' }, links: {} })!.links).toEqual({});
    expect(reviveTheme(JSON.parse(JSON.stringify(old)))).toEqual(old);
  });
});

test('the reveal has a page of its own colour, half the light of the paper until changed', () => {
  for (const base of ['light', 'dark'] as const) expect(DEFAULTS[base].reveal).toBe(dimmed(DEFAULTS[base].bg));
  expect(themeVars({ ...customFrom('light'), colors: { reveal: '#102030' } })).toEqual({ '--reveal-bg': '#102030' });
});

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
      links: {},
      images: { reminder: PIXEL },
      fonts: { display: 'Cinzel' },
      css: '.toolbar { outline: 1px solid red; }',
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

  test('the parts added later: each sets what it colours, and cards follow the panels until given their own', () => {
    const base = customFrom('light');
    expect(themeVars(base)).toEqual({});
    const panelled = { ...base, colors: { panel: '#102030' } };
    expect(themeVars(panelled)['--tip']).toBe('#102030');
    expect(colorOf(panelled, 'tip')).toBe('#102030');
    expect(themeVars({ ...panelled, colors: { panel: '#102030', tip: '#405060' } })['--tip']).toBe('#405060');
    const vars = themeVars({
      ...base,
      colors: {
        text: '#000000',
        line: '#111111',
        well: '#222222',
        field: '#333333',
        backdrop: '#444444',
        kbd: '#555555',
        danger: '#666666',
        emptySeat: '#777777',
      },
    });
    expect(vars['--line']).toBe('#111111');
    expect(vars['--well']).toBe('rgb(34 34 34 / var(--pane-alpha))');
    expect(vars['--field']).toBe('#333333');
    expect(vars['--backdrop']).toBe('rgb(68 68 68 / 0.26)');
    expect(vars['--kbd']).toBe('#555555');
    expect(vars['--danger']).toBe('#666666');
    expect(vars['--empty-a']).toBe('#777777');
  });

  test("a stylesheet of the user's own is kept, counts as a change, and is cut where it is too long", () => {
    expect(touched({ ...customFrom('dark'), css: ' \n' })).toBe(false);
    expect(touched({ ...customFrom('dark'), css: 'a{}' })).toBe(true);
    expect(reviveTheme({ base: 'dark', css: 7 })?.css).toBe('');
    expect(reviveTheme({ base: 'dark', css: 'x'.repeat(MAX_CSS_CHARS + 5) })?.css.length).toBe(MAX_CSS_CHARS);
  });
});
