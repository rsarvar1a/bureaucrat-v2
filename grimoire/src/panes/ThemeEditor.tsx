import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { ColorPicker } from '../components/ColorPicker';
import { Segmented } from '../components/Controls';
import {
  MAX_CSS_CHARS,
  colorOf,
  customFrom,
  freeName,
  themeName,
  ELEMENTS,
  fontName,
  isThemeImage,
  MIN_PANE_OPACITY,
  PANE_OPACITY,
  reviveTheme,
  themeFile,
  tie,
  tieable,
  touched,
  type CustomTheme,
  type FontKey,
  type ImageKey,
  type ThemeKey,
} from '../game/theme';
import { wearersOf } from '../pack/rules';
import { usePack } from '../store/hooks';
import { KINDS, saveFile } from '../store/save';
import { useSettings } from '../store/settings';

const GROUPS = [...new Set(ELEMENTS.map((element) => element.group))];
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

/**
 * What a colour is called. The five a rulepack's types wear are called by the types of the pack in
 * use ("Keepers", "Wreckers"), so the editor speaks of the game on the table and of no other.
 */
const useNamed = (): ((key: ThemeKey) => string) => {
  const pack = usePack();
  return (key) => {
    const wearers = LABEL[key].group === 'Teams' ? wearersOf(pack, key) : [];
    return wearers.length > 0 ? wearers.join(', ') : LABEL[key].label;
  };
};

/**
 * The arrow beside a colour: it opens a list of the other parts, and choosing one ties this colour
 * to that one, to follow it from then on. The list opens upward when it is low on the screen.
 */
const TieMenu = ({ theme, at, onTie }: { theme: CustomTheme; at: ThemeKey; onTie: (to: ThemeKey | null) => void }) => {
  const [open, setOpen] = useState<'down' | 'up' | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const tied = theme.links[at];
  const named = useNamed();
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

/** Monaco is large and wanted by few: it is fetched when the editor is first unfolded. */
const CssEditor = lazy(() => import('../components/CssEditor').catch(() => ({ default: PlainCssEditor })));

/** What the stylesheet is edited in where Monaco could not be fetched (the page opened with no network): a plain field. */
const PlainCssEditor = ({
  value,
  label,
  onChange,
}: {
  value: string;
  surface: string;
  label: string;
  values?: Record<string, readonly string[]>;
  onChange: (value: string) => void;
}) => (
  <textarea
    className="css-editor mono"
    aria-label={label}
    spellCheck={false}
    defaultValue={value}
    onChange={(event) => onChange(event.target.value)}
    onKeyDown={(event) => event.stopPropagation()}
  />
);

/**
 * The user's own theme, part by part: what it is based on, a colour for each part, a picture for
 * the tokens and the reminders, the two fonts, and how solid panels and panes are. A part left
 * alone keeps its base's, so changing the base moves only those. It is applied as it is changed
 * and kept in the browser under its name, among the others the user has made; any of them goes
 * out to a file and comes back from one.
 */
export const ThemeEditor = () => {
  const named = useNamed();
  const { custom, themes, themeId, set, addTheme, pickTheme, renameTheme, deleteTheme } = useSettings();
  const name = themes.find((entry) => entry.id === themeId)?.name ?? '';
  const names = themes.map((entry) => entry.name);
  const [deleting, setDeleting] = useState(false);
  // Folded away, the editor is its list of themes and no more: picking one is all most visits want.
  const [editing, setEditing] = useState(false);
  useEffect(() => setDeleting(false), [themeId]);
  const picker = useRef<HTMLInputElement>(null);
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

  const save = () => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    void saveFile(`${slug || 'grimoire-theme'}.theme.json`, KINDS.theme, () =>
      JSON.stringify(themeFile(custom, name), null, 2),
    );
  };

  const load = async (file: File) => {
    let theme: CustomTheme | null = null;
    let called: string | null = null;
    try {
      const raw: unknown = JSON.parse(await file.text());
      theme = reviveTheme(raw);
      called = themeName((raw as { name?: unknown } | null)?.name);
    } catch {
      /* said below */
    }
    if (!theme) return setError('That is not a saved theme.');
    setError(null);
    // A theme from a file is one more among those kept, under its own name or the file's.
    const fallback = file.name.replace(/(\.theme)?\.json$/i, '');
    addTheme(freeName(called ?? themeName(fallback) ?? 'Loaded theme', names), theme);
  };

  const picture = async (key: ImageKey, file: File) => {
    const image = await discImage(file);
    if (!image) return setError('That picture could not be read.');
    setError(null);
    put('images', key, image);
  };

  const opacity = custom.paneOpacity ?? PANE_OPACITY[custom.base];
  const pack = usePack();
  const hookValues = useMemo(
    () => ({
      'data-pack': [pack.id],
      'data-script': [...pack.scripts.map((script) => script.id), 'custom'],
      'data-character': pack.characters.map((character) => character.id),
      'data-team': pack.types.map((type) => type.id),
      'data-alignment': pack.alignments.map((alignment) => alignment.id),
    }),
    [pack],
  );

  return (
    <section className="theme-editor" aria-label="Custom theme">
      <div className="row theme-pick">
        <select aria-label="Theme" value={themeId} onChange={(event) => pickTheme(event.target.value)}>
          {themes.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
        {editing && (
          <input
            type="text"
            aria-label="Theme name"
            placeholder="Name"
            maxLength={40}
            value={name}
            onChange={(event) => renameTheme(event.target.value)}
            onBlur={() => renameTheme(themeName(name) ?? 'Untitled')}
          />
        )}
        <span className="spacer" />
        <button
          className="ghost icon-button"
          aria-label="New theme"
          title="New theme"
          onClick={() => {
            addTheme(freeName('New theme', names), customFrom(custom.base));
            setEditing(true);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <button
          className="ghost icon-button"
          aria-label="Duplicate this theme"
          title="Duplicate this theme"
          onClick={() => addTheme(freeName(`${name} copy`, names), custom)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        </button>
        <button
          className={`icon-button ${deleting ? 'danger' : 'ghost'}`}
          disabled={themes.length < 2}
          aria-label={deleting ? 'Delete this theme?' : 'Delete this theme'}
          title={
            themes.length < 2 ? 'The only theme there is' : deleting ? 'Press again to delete it' : 'Delete this theme'
          }
          onClick={() => {
            if (deleting) deleteTheme();
            setDeleting(!deleting);
          }}
          onBlur={() => setDeleting(false)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
          </svg>
        </button>
        <button
          className="ghost icon-button"
          aria-label="Edit this theme"
          aria-pressed={editing}
          data-on={editing || undefined}
          title={editing ? 'Fold the editor away' : 'Edit this theme'}
          onClick={() => setEditing(!editing)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20z" />
            <path d="M14.5 6l3 3" />
          </svg>
        </button>
        <span className="divider" />
        <button
          className="ghost icon-button"
          aria-label="Load a theme from a JSON file"
          title="Load a theme from a JSON file"
          onClick={() => picker.current?.click()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
          </svg>
        </button>
        <button
          className="ghost icon-button"
          aria-label="Save this theme to a JSON file"
          title="Save this theme to a JSON file"
          onClick={save}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 4h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
            <path d="M8 4v5h7V4M8 20v-6h8v6" />
          </svg>
        </button>
        <input
          ref={picker}
          type="file"
          hidden
          accept=".json,application/json"
          aria-label="Theme file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void load(file);
          }}
        />
      </div>
      {editing && (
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

          {GROUPS.map((group) => (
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
                    <TieMenu theme={custom} at={key} onTie={(to) => set({ custom: tie(custom, key, to) })} />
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

          <div className="theme-group">
            <h4>Custom CSS</h4>
            <Suspense fallback={<div className="css-editor" aria-busy="true" />}>
              <CssEditor
                key={themeId}
                label="Custom CSS"
                value={custom.css}
                surface={colorOf(custom, 'modal')}
                values={hookValues}
                onChange={(css) => {
                  // Read afresh: this is called a moment after the typing, when the theme may have moved on.
                  const now = useSettings.getState();
                  if (now.themeId === themeId && now.custom.css !== css)
                    now.set({ custom: { ...now.custom, css: css.slice(0, MAX_CSS_CHARS) } });
                }}
              />
            </Suspense>
          </div>
        </>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
};
