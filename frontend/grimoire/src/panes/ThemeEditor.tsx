import { lazy, Suspense, useMemo } from 'react';
import { ThemeEditor as Editor } from '@shared/theme/ThemeEditor';
import { colorOf, ELEMENTS, MAX_CSS_CHARS } from '../game/theme';
import { wearersOf } from '../pack/rules';
import { usePack } from '../store/hooks';
import { useSettings } from '../store/settings';

const TEAMS = new Set<string>(ELEMENTS.filter((element) => element.group === 'Teams').map((element) => element.key));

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
 * The theme editor both sites share (`shared/theme/ThemeEditor.tsx`), on the theme that is worn, with
 * what is the grimoire's alone. It is reached from the library's Themes tab. The five colours a rulepack's types wear are called by the types of
 * the pack in use ("Keepers", "Wreckers"), so the editor speaks of the game on the table and of no
 * other; and a theme here may carry a stylesheet of the user's own.
 */
export const ThemeEditor = () => {
  const { custom, themes, themeId, set, renameTheme } = useSettings();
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
    <Editor
      custom={custom}
      title={themes.find((theme) => theme.id === themeId)?.name ?? ''}
      onChange={(next) => set({ custom: next })}
      rename={renameTheme}
      name={(key) => {
        const wearers = TEAMS.has(key) ? wearersOf(pack, key) : [];
        return wearers.length > 0 ? wearers.join(', ') : null;
      }}
    >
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
    </Editor>
  );
};
