import { customFrom, dimmed, type BaseTheme, type NamedTheme } from './theme';

/**
 * Themes to begin with: palettes people already know from their editors and terminals, laid over
 * the grimoire's parts. They are ordinary themes once they are in the list: any may be changed,
 * renamed or thrown away. The tokens and reminders are left as they come.
 */
type Palette = {
  bg: string;
  /** The darker shade a palette keeps for its bars and wells. */
  deep: string;
  /** The raised one, for panels. */
  surface: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  title: string;
  /** The five colours a rulepack's types wear, in the theme's order (see `ELEMENTS`). */
  teams: [string, string, string, string, string];
};

const preset = (id: string, name: string, base: BaseTheme, palette: Palette): NamedTheme => {
  const [good, outsider, minion, evil, traveler] = palette.teams;
  return {
    id: `preset:${id}`,
    name,
    theme: {
      ...customFrom(base),
      colors: {
        bg: palette.bg,
        glow: palette.surface,
        bar: palette.deep,
        panel: palette.surface,
        modal: palette.surface,
        plate: base === 'dark' ? palette.deep : palette.surface,
        note: base === 'dark' ? palette.deep : palette.surface,
        text: palette.text,
        muted: palette.muted,
        title: palette.title,
        accent: palette.accent,
        onAccent: palette.onAccent,
        held: palette.accent,
        good,
        outsider,
        minion,
        evil,
        traveler,
        reveal: dimmed(palette.bg),
      },
    },
  };
};

/** Raised when presets are added, so settings saved before then are given the new ones once. */
export const PRESETS_VERSION = 1;

export const PRESETS: NamedTheme[] = [
  preset('onedark', 'One Dark', 'dark', {
    bg: '#282c34',
    deep: '#21252b',
    surface: '#2c313a',
    text: '#abb2bf',
    muted: '#7f848e',
    accent: '#61afef',
    onAccent: '#1e2127',
    title: '#e5c07b',
    teams: ['#61afef', '#56b6c2', '#d19a66', '#e06c75', '#c678dd'],
  }),
  preset('gruvbox-dark', 'Gruvbox Dark', 'dark', {
    bg: '#282828',
    deep: '#1d2021',
    surface: '#3c3836',
    text: '#ebdbb2',
    muted: '#a89984',
    accent: '#fabd2f',
    onAccent: '#282828',
    title: '#fabd2f',
    teams: ['#83a598', '#8ec07c', '#fe8019', '#fb4934', '#d3869b'],
  }),
  preset('gruvbox-light', 'Gruvbox Light', 'light', {
    bg: '#fbf1c7',
    deep: '#ebdbb2',
    surface: '#f9f5d7',
    text: '#3c3836',
    muted: '#7c6f64',
    accent: '#af3a03',
    onAccent: '#fbf1c7',
    title: '#3c3836',
    teams: ['#076678', '#427b58', '#af3a03', '#9d0006', '#8f3f71'],
  }),
  preset('solarized-dark', 'Solarized Dark', 'dark', {
    bg: '#002b36',
    deep: '#00212b',
    surface: '#073642',
    text: '#93a1a1',
    muted: '#657b83',
    accent: '#b58900',
    onAccent: '#002b36',
    title: '#b58900',
    teams: ['#268bd2', '#2aa198', '#cb4b16', '#dc322f', '#6c71c4'],
  }),
  preset('solarized-light', 'Solarized Light', 'light', {
    bg: '#fdf6e3',
    deep: '#eee8d5',
    surface: '#fdf6e3',
    text: '#586e75',
    muted: '#839496',
    accent: '#268bd2',
    onAccent: '#fdf6e3',
    title: '#586e75',
    teams: ['#268bd2', '#2aa198', '#cb4b16', '#dc322f', '#6c71c4'],
  }),
  preset('dracula', 'Dracula', 'dark', {
    bg: '#282a36',
    deep: '#21222c',
    surface: '#343746',
    text: '#f8f8f2',
    muted: '#8b93b8',
    accent: '#bd93f9',
    onAccent: '#21222c',
    title: '#ff79c6',
    teams: ['#8be9fd', '#50fa7b', '#ffb86c', '#ff5555', '#bd93f9'],
  }),
  preset('nord', 'Nord', 'dark', {
    bg: '#2e3440',
    deep: '#272c36',
    surface: '#3b4252',
    text: '#e5e9f0',
    muted: '#9aa5b8',
    accent: '#88c0d0',
    onAccent: '#2e3440',
    title: '#88c0d0',
    teams: ['#81a1c1', '#8fbcbb', '#d08770', '#bf616a', '#b48ead'],
  }),
  preset('mocha', 'Catppuccin Mocha', 'dark', {
    bg: '#1e1e2e',
    deep: '#11111b',
    surface: '#313244',
    text: '#cdd6f4',
    muted: '#a6adc8',
    accent: '#cba6f7',
    onAccent: '#11111b',
    title: '#f9e2af',
    teams: ['#89b4fa', '#94e2d5', '#fab387', '#f38ba8', '#cba6f7'],
  }),
  preset('latte', 'Catppuccin Latte', 'light', {
    bg: '#eff1f5',
    deep: '#dce0e8',
    surface: '#e6e9ef',
    text: '#4c4f69',
    muted: '#6c6f85',
    accent: '#8839ef',
    onAccent: '#eff1f5',
    title: '#4c4f69',
    teams: ['#1e66f5', '#179299', '#fe640b', '#d20f39', '#8839ef'],
  }),
  preset('tokyo-night', 'Tokyo Night', 'dark', {
    bg: '#1a1b26',
    deep: '#16161e',
    surface: '#24283b',
    text: '#c0caf5',
    muted: '#787c99',
    accent: '#7aa2f7',
    onAccent: '#16161e',
    title: '#bb9af7',
    teams: ['#7aa2f7', '#7dcfff', '#ff9e64', '#f7768e', '#bb9af7'],
  }),
  preset('rose-pine', 'Rosé Pine', 'dark', {
    bg: '#191724',
    deep: '#12101b',
    surface: '#26233a',
    text: '#e0def4',
    muted: '#908caa',
    accent: '#ebbcba',
    onAccent: '#191724',
    title: '#f6c177',
    teams: ['#9ccfd8', '#31748f', '#f6c177', '#eb6f92', '#c4a7e7'],
  }),
  preset('monokai', 'Monokai', 'dark', {
    bg: '#272822',
    deep: '#1e1f1c',
    surface: '#3e3d32',
    text: '#f8f8f2',
    muted: '#a59f85',
    accent: '#a6e22e',
    onAccent: '#272822',
    title: '#e6db74',
    teams: ['#66d9ef', '#a6e22e', '#fd971f', '#f92672', '#ae81ff'],
  }),
];

/** `themes` with every preset it does not hold added after it. */
export const withPresets = (themes: NamedTheme[]): NamedTheme[] => [
  ...themes,
  ...PRESETS.filter((entry) => !themes.some((kept) => kept.id === entry.id)),
];
