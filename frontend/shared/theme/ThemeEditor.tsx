import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '../ui/Controls';
import { ColorPicker } from './ColorPicker';
import {
  colorOf,
  customFrom,
  themeName,
  ELEMENTS,
  fontName,
  isThemeImage,
  MIN_PANE_OPACITY,
  PANE_OPACITY,
  tie,
  tieable,
  touched,
  type CustomTheme,
  type FontKey,
  type ImageKey,
  type ThemeKey,
} from './theme';

const GROUPS: string[] = [...new Set(ELEMENTS.map((element) => element.group))];
const IMAGES: { key: ImageKey; label: string }[] = [
  { key: 'token', label: 'Tokens' },
  { key: 'reminder', label: 'Reminders' },
];
/** Families at Google Fonts that suit each face; any other of its names may be typed. */
const FONTS: { key: FontKey; label: string; own: string; ideas: string[] }[] = [
  {
    key: 'display',
    label: 'Titles',
    own: 'Dumbledor',
    ideas: [
      'Cinzel',
      'IM Fell English SC',
      'Uncial Antiqua',
      'Pirata One',
      'MedievalSharp',
      'Cormorant Garamond',
      'Playfair Display',
      'Germania One',
    ],
  },
  {
    key: 'body',
    label: 'Text',
    own: 'Trade Gothic',
    ideas: [
      'Inter',
      'Lato',
      'Source Sans 3',
      'Crimson Text',
      'EB Garamond',
      'Merriweather',
      'Roboto Condensed',
      'Oswald',
    ],
  },
];

/** A disc is small: a picture for one is cropped square and drawn down, so a theme's file stays light. */
const SIDE = 512;
const discImage = async (file: Blob): Promise<string | null> => {
  try {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(SIDE, side);
    canvas
      .getContext('2d')
      ?.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    bitmap.close();
    const url = canvas.toDataURL('image/webp', 0.85);
    return isThemeImage(url) ? url : null;
  } catch {
    return null;
  }
};

const LABEL = Object.fromEntries(ELEMENTS.map((element) => [element.key, element])) as Record<
  ThemeKey,
  (typeof ELEMENTS)[number]
>;

/** What a colour is called: the site's own word for it where it has one. */
type Named = (key: ThemeKey) => string;

/**
 * The arrow beside a colour: it opens a list of the other parts, and choosing one ties this colour
 * to that one, to follow it from then on. The list opens upward when it is low on the screen.
 */
const TieMenu = ({
  theme,
  at,
  named,
  onTie,
}: {
  theme: CustomTheme;
  at: ThemeKey;
  named: Named;
  onTie: (to: ThemeKey | null) => void;
}) => {
  const [open, setOpen] = useState<'down' | 'up' | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const tied = theme.links[at];
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(null);
    };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.removeEventListener('pointerdown', away, true);
      window.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  const label = named(at);
  return (
    <span className="tie" ref={root}>
      <button
        className="ghost"
        aria-label={`Tie ${label} to another colour`}
        aria-haspopup="listbox"
        aria-expanded={open !== null}
        data-on={tied ? true : undefined}
        title={tied ? `Follows ${LABEL[tied].group}: ${named(tied)}` : 'Take this colour from another'}
        onClick={(event) =>
          setOpen(
            open ? null : event.currentTarget.getBoundingClientRect().top > window.innerHeight * 0.55 ? 'up' : 'down',
          )
        }
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5M14 4h6v6M20 4l-9 9" />
        </svg>
      </button>
      {open && (
        <ul
          className="tie-list"
          role="listbox"
          aria-label={`What ${label} follows`}
          data-up={open === 'up' || undefined}
        >
          {tied && (
            <li
              role="option"
              aria-selected={false}
              onClick={() => {
                onTie(null);
                setOpen(null);
              }}
            >
              <i />
              <span>Its own colour</span>
            </li>
          )}
          {tieable(theme, at).map((key) => (
            <li
              key={key}
              role="option"
              aria-selected={tied === key}
              onClick={() => {
                onTie(key);
                setOpen(null);
              }}
            >
              <i style={{ background: colorOf(theme, key) }} />
              <span>
                <small>{LABEL[key].group}</small> {named(key)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
};

const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

/**
 * The suggestions drawn each in itself. One stylesheet is asked of Google Fonts for all of them,
 * cut down to the letters of their names, and its families are renamed on the way in so that a
 * cut-down face can never stand in for the whole one a theme uses.
 */
const PREVIEW = 'Preview ';
let previews: Promise<void> | null = null;
const loadPreviews = (): Promise<void> =>
  (previews ??= (async () => {
    const names = FONTS.flatMap((font) => font.ideas);
    const letters = [...new Set(names.join(''))].join('');
    const query = names.map((name) => `family=${name.replace(/ /g, '+')}`).join('&');
    const answer = await fetch(`https://fonts.googleapis.com/css2?${query}&text=${encodeURIComponent(letters)}`);
    if (!answer.ok) throw new Error(String(answer.status));
    const style = document.createElement('style');
    style.textContent = (await answer.text()).replace(/font-family:\s*'([^']+)'/g, `font-family: '${PREVIEW}$1'`);
    document.head.append(style);
  })().catch(() => {
    // Out of reach: the names are listed in the page's own type, and the next opening asks again.
    previews = null;
  }));

type FontFieldProps = {
  label: string;
  /** What the face is while the field is empty. */
  fallback: string;
  ideas: string[];
  value: string;
  onChange: (name: string | null) => void;
};

/**
 * A font by name: taken when one is picked, the field is left or Enter is pressed, so no
 * half-typed name is fetched. The suggestions open under the field, narrowed by what is typed.
 */
const FontField = ({ label, fallback, ideas, value, onChange }: FontFieldProps) => {
  const [typed, setTyped] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  useEffect(() => setTyped(value), [value]);

  const commit = (text: string) => {
    const name = fontName(text);
    if (name !== (value || null)) onChange(name);
    setTyped(name ?? '');
    setOpen(false);
    setActive(-1);
  };
  const wanted = typed.trim().toLowerCase();
  // Untouched, the field shows every suggestion; typed in, those that match.
  const shown = typed === value ? ideas : ideas.filter((idea) => idea.toLowerCase().includes(wanted));

  return (
    <label className="theme-row font-field">
      <span>{label}</span>
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`fonts-${label}`}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={`${fallback} (default)`}
        value={typed}
        onFocus={() => {
          setOpen(true);
          void loadPreviews();
        }}
        onChange={(event) => {
          setTyped(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onBlur={() => commit(typed)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') return commit(active >= 0 && shown[active] ? shown[active] : typed);
          if (event.key === 'Escape' && open) {
            event.stopPropagation();
            return setOpen(false);
          }
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          setOpen(true);
          const step = event.key === 'ArrowDown' ? 1 : -1;
          setActive(shown.length ? (active + step + shown.length) % shown.length : -1);
        }}
      />
      {open && shown.length > 0 && (
        <ul className="font-list" id={`fonts-${label}`} role="listbox" aria-label={`${label} fonts`}>
          {shown.map((idea, index) => (
            <li
              key={idea}
              role="option"
              aria-selected={idea === value}
              data-active={index === active || undefined}
              style={{ fontFamily: `'${PREVIEW}${idea}', var(--body)` }}
              // Before the field loses the focus, or it would take what is typed instead.
              onMouseDown={(event) => {
                event.preventDefault();
                commit(idea);
              }}
            >
              {idea}
            </li>
          ))}
        </ul>
      )}
    </label>
  );
};

/**
 * The user's own theme, part by part: what it is based on, a colour for each part, a picture for
 * the tokens and the reminders, the two fonts, and how solid panels and panes are. The site keeps
 * the themes and hands them in; this draws them and says what was changed. A part left
 * alone keeps its base's, so changing the base moves only those. It is applied as it is changed
 * and kept in the browser under its name, among the others the user has made (the library's Themes
 * tab is where they are listed, made, copied, thrown away and moved as files).
 */
export type ThemeEditorProps = {
  /** The theme being worn and worked on, and what it is called. */
  custom: CustomTheme;
  title: string;
  /** The theme that is on, changed. */
  onChange: (custom: CustomTheme) => void;
  rename: (name: string) => void;
  /** The site's own name for a part, or null for the usual one. */
  name?: (key: ThemeKey) => string | null;
  /** The groups of parts the site draws anything in; all of them if not said. */
  groups?: readonly string[];
  /** Whether the site has discs to lay a picture on. */
  pictures?: boolean;
  /** More of the editor, under the rest: the grimoire's stylesheet of the user's own. */
  children?: ReactNode;
};

export const ThemeEditor = ({
  custom,
  title,
  onChange,
  rename,
  name: siteName,
  groups = GROUPS,
  pictures = true,
  children,
}: ThemeEditorProps) => {
  const named: Named = (key) => siteName?.(key) ?? LABEL[key].label;
  const set = ({ custom: next }: { custom: CustomTheme }) => onChange(next);
  const [error, setError] = useState<string | null>(null);

  const change = (patch: Partial<CustomTheme>) => set({ custom: { ...custom, ...patch } });
  /** One entry of a part set, or with null put back to the base's. */
  const put = <Part extends 'colors' | 'images' | 'fonts'>(
    part: Part,
    key: keyof CustomTheme[Part],
    value: string | null,
  ) => {
    const next = { ...custom[part] } as Record<string, string>;
    if (value === null) delete next[key as string];
    else next[key as string] = value;
    change({ [part]: next });
  };
  // A colour chosen by hand is the part's own again: the tie, if it had one, is let go. So is one reset.
  const paint = (key: ThemeKey, color: string | null) => {
    const free = tie(custom, key, null);
    const colors = { ...free.colors };
    if (color === null) delete colors[key];
    else colors[key] = color;
    set({ custom: { ...free, colors } });
  };

  const picture = async (key: ImageKey, file: File) => {
    const image = await discImage(file);
    if (!image) return setError('That picture could not be read.');
    setError(null);
    put('images', key, image);
  };

  const opacity = custom.paneOpacity ?? PANE_OPACITY[custom.base];
  return (
    <section className="theme-editor" aria-label="Custom theme">
      <div className="row theme-pick">
        <input
          type="text"
          aria-label="Theme name"
          placeholder="Name"
          maxLength={40}
          value={title}
          onChange={(event) => rename(event.target.value)}
          onBlur={() => rename(themeName(title) ?? 'Untitled')}
        />
      </div>
      <>
        <div className="row">
          <span className="muted">Based on</span>
          <Segmented
            label="Based on"
            value={custom.base}
            onChange={(base) => change({ base })}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <button
            className="ghost icon-button"
            disabled={!touched(custom)}
            aria-label="Reset the theme"
            title="Put everything back to the base's"
            onClick={() => set({ custom: customFrom(custom.base) })}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.6-5.9" />
              <path d="M4 4v4.5h4.5" />
            </svg>
          </button>
        </div>

        {GROUPS.filter((group) => groups.includes(group)).map((group) => (
          <div key={group} className="theme-group">
            <h4>{group}</h4>
            <div className="swatches">
              {ELEMENTS.filter((element) => element.group === group).map(({ key }) => (
                <span
                  key={key}
                  className="swatch"
                  data-set={custom.colors[key] || custom.links[key] ? true : undefined}
                  data-tied={custom.links[key] ? true : undefined}
                >
                  <ColorPicker
                    label={named(key)}
                    value={colorOf(custom, key)}
                    onChange={(color) => paint(key, color)}
                  />
                  <span>
                    {named(key)}
                    {custom.links[key] && (
                      <small>
                        {LABEL[custom.links[key]].group}: {named(custom.links[key])}
                      </small>
                    )}
                  </span>
                  <TieMenu
                    theme={custom}
                    at={key}
                    named={named}
                    onTie={(to) => set({ custom: tie(custom, key, to) })}
                  />
                  {(custom.colors[key] || custom.links[key]) && (
                    <button
                      className="ghost"
                      aria-label={`Reset ${named(key)}`}
                      title="Back to the base's"
                      onClick={() => paint(key, null)}
                    >
                      <Cross />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        ))}

        {pictures && (
          <div className="theme-group">
            <h4>Pictures</h4>
            <div className="theme-rows">
              {IMAGES.map(({ key, label }) => (
                <div key={key} className="theme-row">
                  <span>{label}</span>
                  {custom.images[key] && (
                    <span className="theme-thumb" style={{ ['--thumb' as string]: `url("${custom.images[key]}")` }} />
                  )}
                  <label className="button ghost">
                    {custom.images[key] ? 'Change' : 'Choose a picture'}
                    <input
                      type="file"
                      hidden
                      accept="image/*"
                      aria-label={`${label} picture`}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) void picture(key, file);
                      }}
                    />
                  </label>
                  {custom.images[key] && (
                    <button
                      className="ghost icon-button"
                      aria-label={`Remove the ${label.toLowerCase()} picture`}
                      title="Remove"
                      onClick={() => put('images', key, null)}
                    >
                      <Cross />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="theme-group">
          <h4>Fonts</h4>
          <div className="theme-rows">
            {FONTS.map(({ key, label, own, ideas }) => (
              <FontField
                key={key}
                label={label}
                fallback={own}
                ideas={ideas}
                value={custom.fonts[key] ?? ''}
                onChange={(name) => put('fonts', key, name)}
              />
            ))}
          </div>
          <p className="muted small">Compatible with Google Fonts!</p>
        </div>

        <label className="slider">
          <span>Panel and pane opacity</span>
          <input
            type="range"
            min={MIN_PANE_OPACITY}
            max={1}
            step={0.01}
            value={opacity}
            onChange={(event) => change({ paneOpacity: Number(event.target.value) })}
            onDoubleClick={() => change({ paneOpacity: null })}
          />
          <span className="muted">{Math.round(opacity * 100)}%</span>
        </label>

        {children}
      </>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
};
