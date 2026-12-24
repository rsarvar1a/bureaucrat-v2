/**
 * A theme of the user's own: one of the two that come with the grimoire, with any of its parts
 * recoloured. Pure: what a theme is, what it sets on the page (`themeVars`, as CSS custom
 * properties over the stylesheet's own), and how one is read back from a file.
 */
export type BaseTheme = 'light' | 'dark';

/** The parts that can be coloured, in the order and groups the settings draw them. */
export const ELEMENTS = [
  { key: 'bg', label: 'Background', group: 'Page' },
  { key: 'glow', label: 'Glow', group: 'Page' },
  { key: 'bar', label: 'Toolbar', group: 'Page' },
  { key: 'panel', label: 'Panels', group: 'Surfaces' },
  { key: 'modal', label: 'Modals', group: 'Surfaces' },
  { key: 'plate', label: 'Nameplates', group: 'Surfaces' },
  { key: 'note', label: 'Notes', group: 'Surfaces' },
  { key: 'text', label: 'Text', group: 'Text' },
  { key: 'muted', label: 'Quiet text', group: 'Text' },
  { key: 'title', label: 'Titles', group: 'Text' },
  { key: 'accent', label: 'Accent', group: 'Accent' },
  { key: 'onAccent', label: 'Text on the accent', group: 'Accent' },
  { key: 'held', label: 'In play', group: 'Accent' },
  // Five colours a rulepack's types and alignments wear (its `tone`s). The editor names each by
  // whatever of the pack in use wears it; these are what they are called when nothing does.
  { key: 'good', label: 'First', group: 'Teams' },
  { key: 'outsider', label: 'Second', group: 'Teams' },
  { key: 'minion', label: 'Third', group: 'Teams' },
  { key: 'evil', label: 'Fourth', group: 'Teams' },
  { key: 'traveler', label: 'Fifth', group: 'Teams' },
  { key: 'token', label: 'Tokens', group: 'Tokens' },
  { key: 'tokenInk', label: 'Token lettering', group: 'Tokens' },
  { key: 'reminder', label: 'Reminders', group: 'Tokens' },
  { key: 'reminderInk', label: 'Reminder lettering', group: 'Tokens' },
  { key: 'reveal', label: 'Background', group: 'Reveal' },
] as const;

export type ThemeKey = (typeof ELEMENTS)[number]['key'];
export type ThemeColors = Partial<Record<ThemeKey, string>>;

/** The discs a picture can be laid on, and the two faces of type. */
export type ImageKey = 'token' | 'reminder';
export type FontKey = 'display' | 'body';

/**
 * Everything here holds only what was changed, so changing `base` moves all that was left alone
 * and nothing that was not. A part in `links` takes its colour from another part, whatever that
 * is at the time, and follows it when it changes. `paneOpacity` is how solid panels and panes are (null: the base's);
 * an image is a `data:` address, so a theme is whole in its one file; a font is the name of a
 * family at Google Fonts.
 */
export type CustomTheme = {
  base: BaseTheme;
  colors: ThemeColors;
  links: Partial<Record<ThemeKey, ThemeKey>>;
  paneOpacity: number | null;
  images: Partial<Record<ImageKey, string>>;
  fonts: Partial<Record<FontKey, string>>;
};

/** What each part is until it is changed: the stylesheet's own values, for the pickers to start from. */
export const DEFAULTS: Record<BaseTheme, Record<ThemeKey, string>> = {
  light: {
    bg: '#efe6d1',
    glow: '#f8f2e2',
    bar: '#e9dfc7',
    panel: '#f8f2e4',
    modal: '#f8f2e4',
    plate: '#fcf7ea',
    note: '#fcf7ea',
    text: '#231a10',
    muted: '#74654e',
    title: '#231a10',
    accent: '#8f3a1d',
    onAccent: '#fff8ea',
    held: '#86610a',
    good: '#1f6fc4',
    outsider: '#0e8494',
    minion: '#c05a17',
    evil: '#b3261e',
    traveler: '#7a4fb5',
    token: '#efe3c4',
    tokenInk: '#2a2015',
    reminder: '#3d2f63',
    reminderInk: '#ffffff',
    reveal: '#787369',
  },
  dark: {
    bg: '#14101c',
    glow: '#2a2040',
    bar: '#0c0912',
    panel: '#1e182c',
    modal: '#1e182c',
    plate: '#1b1526',
    note: '#1b1526',
    text: '#ece6f5',
    muted: '#a79fb8',
    title: '#d9b45f',
    accent: '#d9b45f',
    onAccent: '#1b1408',
    held: '#d9b45f',
    good: '#5aa7f0',
    outsider: '#57c7d4',
    minion: '#e58a4e',
    evil: '#e2605b',
    traveler: '#b48be0',
    token: '#efe3c4',
    tokenInk: '#2a2015',
    reminder: '#3d2f63',
    reminderInk: '#ffffff',
    reveal: '#0a080e',
  },
};

export const PANE_OPACITY: Record<BaseTheme, number> = { light: 0.93, dark: 0.88 };
export const MIN_PANE_OPACITY = 0.3;

export const customFrom = (base: BaseTheme): CustomTheme => ({
  base,
  colors: {},
  links: {},
  paneOpacity: null,
  images: {},
  fonts: {},
});

/** Whether anything of the theme is its user's and not its base's. */
export const touched = (theme: CustomTheme): boolean =>
  theme.paneOpacity !== null ||
  [theme.colors, theme.links, theme.images, theme.fonts].some((part) => Object.keys(part).length > 0);

/** The type the grimoire falls back to, behind a font of the user's. */
const STACKS: Record<FontKey, string> = {
  display: "Dumbledor, 'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  body: "TradeGothicLT, 'News Cycle', 'Helvetica Neue', Arial, system-ui, sans-serif",
};

const FONT = /^[A-Za-z0-9][A-Za-z0-9 ]{0,59}$/;
/** A family's name as typed, tidied; null if it could not be one. */
export const fontName = (typed: string): string | null => {
  const name = typed.trim().replace(/\s+/g, ' ');
  return FONT.test(name) ? name : null;
};

/** Where Google Fonts serves a family's stylesheet: both weights, or the one it has (`plain`). */
export const fontHref = (name: string, plain = false): string =>
  `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}${plain ? '' : ':wght@400;700'}&display=swap`;

/** A picture small enough to live in a theme: a raster `data:` address, nothing that could run. */
export const MAX_IMAGE_CHARS = 600_000;
const IMAGE = /^data:image\/(png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/]+=*$/;
export const isThemeImage = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_IMAGE_CHARS && IMAGE.test(value);

/** A disc of one colour, lit from the upper left as the tokens are. */
const disc = (color: string, light: number, dark: number): string =>
  `radial-gradient(circle at 34% 28%, color-mix(in srgb, ${color}, #fff ${light}%) 0%, ${color} 50%, color-mix(in srgb, ${color}, #000 ${dark}%) 100%)`;

const HEX = /^#[0-9a-f]{6}$/i;
/** `#rrggbb` as the three numbers CSS takes in `rgb(r g b / a)`. */
export const triplet = (hex: string): string => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(' ');

/** The part a tied part ends at, following one tie to the next; itself if it is tied to nothing. */
const sourceOf = (theme: Pick<CustomTheme, 'links'>, key: ThemeKey): ThemeKey => {
  const seen = new Set<ThemeKey>([key]);
  let at = key;
  for (let next = theme.links[at]; next && !seen.has(next); next = theme.links[at]) {
    seen.add(next);
    at = next;
  }
  return at;
};

/** The colour a part is drawn in: its own, or that of the part it is tied to, or the base's. */
export const colorOf = (theme: CustomTheme, key: ThemeKey): string => {
  const source = sourceOf(theme, key);
  return theme.colors[source] ?? DEFAULTS[theme.base][source];
};

/** The parts `key` could be tied to: every other one that does not, by its own ties, come back to it. */
export const tieable = (theme: Pick<CustomTheme, 'links'>, key: ThemeKey): ThemeKey[] =>
  ELEMENTS.map((element) => element.key).filter((other) => other !== key && sourceOf(theme, other) !== key);

/**
 * `key` tied to `to`, or with null set free again. A tie that would go round in a circle is not
 * made. A tied part keeps no colour of its own.
 */
export const tie = (theme: CustomTheme, key: ThemeKey, to: ThemeKey | null): CustomTheme => {
  const links = { ...theme.links };
  delete links[key];
  if (to === null) return { ...theme, links };
  if (!tieable({ links }, key).includes(to)) return theme;
  const colors = { ...theme.colors };
  delete colors[key];
  return { ...theme, colors, links: { ...links, [key]: to } };
};

/** Every colour the theme changes, the tied parts among them as what they are tied to. */
const painted = (theme: CustomTheme): ThemeColors => ({
  ...theme.colors,
  ...Object.fromEntries((Object.keys(theme.links) as ThemeKey[]).map((key) => [key, colorOf(theme, key)])),
});

/** A colour at half its light: what the reveal's page is to a theme's own, until it is given another. */
export const dimmed = (hex: string): string =>
  '#' +
  [1, 3, 5]
    .map((at) =>
      Math.round(parseInt(hex.slice(at, at + 2), 16) / 2)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

/**
 * The custom properties a theme sets on the page, over those of its base. One colour may stand
 * behind several: the accent is also its own tints, the text is also the hairlines drawn in it.
 */
export const themeVars = (theme: CustomTheme): Record<string, string> => {
  const colors = painted(theme);
  const vars: Record<string, string> = {};
  if (theme.paneOpacity !== null) vars['--pane-alpha'] = String(theme.paneOpacity);
  if (colors.token) vars['--token-face'] = disc(colors.token, 55, 22);
  if (colors.tokenInk) vars['--ink'] = colors.tokenInk;
  if (colors.reminderInk) vars['--reminder-ink'] = colors.reminderInk;
  if (colors.reminder) vars['--reminder-face'] = disc(colors.reminder, 25, 40);
  if (theme.images.token) vars['--token-image'] = `url("${theme.images.token}")`;
  if (theme.images.reminder) vars['--reminder-image'] = `url("${theme.images.reminder}")`;
  for (const key of ['display', 'body'] as const)
    if (theme.fonts[key]) vars[`--${key}`] = `'${theme.fonts[key]}', ${STACKS[key]}`;
  const direct: Partial<Record<ThemeKey, string[]>> = {
    bg: ['--bg'],
    glow: ['--glow'],
    plate: ['--plate', '--chip'],
    note: ['--note'],
    muted: ['--muted'],
    title: ['--title'],
    onAccent: ['--on-accent'],
    held: ['--held'],
    good: ['--good'],
    outsider: ['--outsider'],
    minion: ['--minion'],
    evil: ['--evil'],
    traveler: ['--traveler'],
    reveal: ['--reveal-bg'],
  };
  for (const [key, names] of Object.entries(direct) as [ThemeKey, string[]][]) {
    const color = colors[key];
    if (color) for (const name of names) vars[name] = color;
  }
  if (colors.bar) vars['--bar-rgb'] = triplet(colors.bar);
  if (colors.modal) vars['--modal-rgb'] = triplet(colors.modal);
  if (colors.panel) {
    const rgb = triplet(colors.panel);
    vars['--panel-rgb'] = rgb;
    vars['--soft-rgb'] = rgb;
    vars['--panel-solid'] = `rgb(${rgb} / 0.98)`;
    vars['--tip'] = colors.panel;
  }
  if (colors.text) {
    const rgb = triplet(colors.text);
    vars['--text'] = colors.text;
    vars['--text-2'] = colors.text;
    vars['--fg'] = rgb;
    vars['--line'] = `rgb(${rgb} / 0.22)`;
  }
  if (colors.accent) {
    const rgb = triplet(colors.accent);
    vars['--gold'] = colors.accent;
    vars['--accent-soft'] = `rgb(${rgb} / 0.14)`;
    vars['--accent-line'] = `rgb(${rgb} / 0.5)`;
    vars['--accent-halo'] = `rgb(${rgb} / 0.22)`;
  }
  return vars;
};

/** A theme with the name its user gave it, as the browser keeps the ones they have made. */
export type NamedTheme = { id: string; name: string; theme: CustomTheme };

/** A theme as it is saved to a file, under its name. */
export const themeFile = (theme: CustomTheme, name?: string) => ({
  format: 'grimoire.theme' as const,
  version: 1 as const,
  ...(name ? { name } : {}),
  ...theme,
});

/** A name as typed or read from a file, tidied and no longer than a label has room for; null if there is none. */
export const themeName = (raw: unknown): string | null => {
  const name = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
  return name || null;
};

/** A name nothing in `taken` has: the one wanted, or that with the first number free after it. */
export const freeName = (wanted: string, taken: string[]): string => {
  if (!taken.includes(wanted)) return wanted;
  for (let count = 2; ; count++) if (!taken.includes(`${wanted} ${count}`)) return `${wanted} ${count}`;
};

/** The themes kept in the browser, read back: those that are themes, each id once. */
export const reviveThemes = (raw: unknown): NamedTheme[] => {
  const seen = new Set<string>();
  const themes: NamedTheme[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    const record = entry as { id?: unknown; name?: unknown; theme?: unknown } | null;
    const theme = reviveTheme(record?.theme);
    if (!theme || typeof record?.id !== 'string' || seen.has(record.id)) continue;
    seen.add(record.id);
    themes.push({ id: record.id, name: themeName(record.name) ?? 'Untitled', theme });
  }
  return themes;
};

/** A theme read back from anywhere: a saved file or the settings. Null if it is not one; what is not what it should be is dropped. */
export const reviveTheme = (raw: unknown): CustomTheme | null => {
  const record = raw as Record<
    'format' | 'base' | 'colors' | 'links' | 'paneOpacity' | 'images' | 'fonts',
    unknown
  > | null;
  if (!record || typeof record !== 'object') return null;
  if (record.format !== undefined && record.format !== 'grimoire.theme') return null;
  if (record.base !== 'light' && record.base !== 'dark') return null;
  const part = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  let theme = customFrom(record.base);
  for (const { key } of ELEMENTS) {
    const color = part(record.colors)[key];
    if (typeof color === 'string' && HEX.test(color)) theme.colors[key] = color.toLowerCase();
  }
  // A theme from before parts could be tied is from before modals and notes had colours of their
  // own: there they were the panels' and the nameplates', and so they stay, by a tie.
  if (record.links === undefined) {
    if (theme.colors.panel && !theme.colors.modal) theme = tie(theme, 'modal', 'panel');
    if (theme.colors.plate && !theme.colors.note) theme = tie(theme, 'note', 'plate');
  }
  // Ties are made one at a time, so one that names no part, or closes a circle, is left out.
  const keys = new Set<string>(ELEMENTS.map((element) => element.key));
  for (const { key } of ELEMENTS) {
    const to = part(record.links)[key];
    if (typeof to === 'string' && keys.has(to)) theme = tie(theme, key, to as ThemeKey);
  }
  for (const key of ['token', 'reminder'] as const) {
    const image = part(record.images)[key];
    if (isThemeImage(image)) theme.images[key] = image;
  }
  for (const key of ['display', 'body'] as const) {
    const font = part(record.fonts)[key];
    const name = typeof font === 'string' ? fontName(font) : null;
    if (name) theme.fonts[key] = name;
  }
  if (typeof record.paneOpacity === 'number' && Number.isFinite(record.paneOpacity))
    theme.paneOpacity = Math.min(1, Math.max(MIN_PANE_OPACITY, record.paneOpacity));
  return theme;
};
