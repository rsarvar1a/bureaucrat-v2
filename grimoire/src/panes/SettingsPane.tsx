import { useEffect, useMemo, useState } from 'react';
import { MAX_SHIFT } from '../game/layout';
import { useCompact, useTouch } from '../store/screen';
import { Field, Segmented } from '../components/Controls';
import { REMINDER_GAP } from '../game/layout';
import { Modal } from '../components/Modal';
import { ACTIONS, labelOf, offered, together, type ActionId } from '../hotkeys/actions';
import { bindingOf, conflicts, formatBinding } from '../hotkeys/bindings';
import { isMac, useBindings, useHas, usePack } from '../store/hooks';
import { customFrom, touched } from '../game/theme';
import { useSettings } from '../store/settings';
import { ThemeEditor } from './ThemeEditor';
import { useUi } from '../store/ui';

const GROUPS = [...new Set(ACTIONS.map((action) => action.group))];

const COFFEE = 'https://www.buymeacoffee.com/rsarvaria';

/**
 * The last of the pane: whose game the rulepack in use is, in the pack's own words, and a cup of
 * coffee. The button is drawn here in the text face of the theme, so showing it asks nothing of
 * anyone else's server; only a press goes there.
 */
const About = () => {
  const pack = usePack();
  return (
    <div className="about">
      {pack.notice && (
        <p className="muted small">
          <strong>{pack.name}.</strong> {pack.notice}
        </p>
      )}
      <a className="coffee" href={COFFEE} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M5 9h12l-1.2 9.2A2 2 0 0 1 13.8 20H8.2a2 2 0 0 1-2-1.8z"
            fill="#FFDD00"
            stroke="#fff"
            strokeWidth="1.4"
          />
          <path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16.4" fill="none" stroke="#fff" strokeWidth="1.4" />
          <path
            d="M8.5 6.5c0-1.2 1-1.3 1-2.5M12 6.5c0-1.2 1-1.3 1-2.5"
            fill="none"
            stroke="#fff"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
        Buy me a coffee
      </a>
    </div>
  );
};

/** Settings: the keys, first of all. Click a key and press another to rebind it. */
type Sized = 'tokenScale' | 'reminderScale' | 'tokenSpacing' | 'reminderGap' | 'summaryScale' | 'ringShift';

/** Where the middle of the ring is, across the page. */
const aside = (value: number) => {
  const amount = Math.round(value * 100);
  return amount === 0 ? 'Centred' : amount > 0 ? `${amount}% right` : `${-amount}% left`;
};

const percent = (value: number) => `${Math.round(value * 100)}%`;
/** A gap reads as what it is: how far apart, touching, or how far over one another. */
const gap = (value: number) => {
  const amount = Math.round(value * 100);
  return amount === 0 ? 'Touching' : amount > 0 ? `${amount}% apart` : `${-amount}% overlap`;
};

type SliderProps = {
  label: string;
  setting: Sized;
  min: number;
  max: number;
  /** What a double click puts it back to. */
  initial?: number;
  format?: (value: number) => string;
  step?: number;
};

/** One of the ring's measures. */
const Slider = ({ label, setting, min, max, initial = 1, format = percent, step = 0.05 }: SliderProps) => {
  const value = useSettings((state) => state[setting]);
  const set = useSettings((state) => state.set);
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => set({ [setting]: Number(event.target.value) })}
        onDoubleClick={() => set({ [setting]: initial })}
      />
      <span className="muted">{format(value)}</span>
    </label>
  );
};

export const SettingsPane = () => {
  // Keys are for a keyboard: a touch screen is not shown a table of them.
  const touch = useTouch();
  const compact = useCompact();
  const {
    bindings: overrides,
    bind,
    resetBinding,
    resetBindings,
    theme,
    custom,
    nightBadges,
    hideBar,
    summaryShown,
    reduceMotion,
    shapes,
    highContrast,
    set,
  } = useSettings();
  const setCapturing = useUi((state) => state.setCapturing);
  const bindings = useBindings();
  const clashes = useMemo(() => conflicts(bindings, together), [bindings]);
  const has = useHas();
  const [capturing, setCapture] = useState<ActionId | null>(null);

  // While a row waits for its key, every key press is that row's: Escape gives up, Backspace
  // or Delete leaves the action with no key, anything else is the new binding.
  useEffect(() => {
    setCapturing(capturing !== null);
    if (!capturing) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') return setCapture(null);
      if (event.code === 'Backspace' || event.code === 'Delete') {
        bind(capturing, null);
        return setCapture(null);
      }
      const pressed = bindingOf(event);
      if (!pressed) return;
      bind(capturing, pressed);
      setCapture(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      setCapturing(false);
    };
  }, [capturing, bind, setCapturing]);

  return (
    <Modal title="Settings" size="broad" footer={<About />}>
      <h3>Grimoire</h3>
      <Field label="Theme">
        <Segmented
          label="Theme"
          value={theme}
          // A theme of one's own starts from whichever was on, until it has been touched.
          onChange={(next) =>
            set(
              next === 'custom' && theme !== 'custom' && !touched(custom)
                ? { theme: next, custom: customFrom(theme) }
                : { theme: next },
            )
          }
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
      </Field>
      {theme === 'custom' && <ThemeEditor />}
      <Field label="Tokens">
        <Slider label="Size" setting="tokenScale" min={0.6} max={1.4} />
        <Slider label="Spacing" setting="tokenSpacing" min={0.5} max={1} />
      </Field>
      <Field label="Reminders">
        <Slider label="Size" setting="reminderScale" min={0.6} max={1.6} />
        <Slider label="Spacing" setting="reminderGap" min={-0.5} max={0.6} initial={REMINDER_GAP} format={gap} />
      </Field>
      {!compact && (
        <Field label="Ring">
          <Slider
            label="Position"
            setting="ringShift"
            min={-MAX_SHIFT}
            max={MAX_SHIFT}
            step={0.01}
            initial={0}
            format={aside}
          />
        </Field>
      )}
      <Field label="Summary">
        <label className="check">
          <input
            type="checkbox"
            checked={summaryShown}
            onChange={(event) => set({ summaryShown: event.target.checked })}
          />
          Show the script and the counts in the middle of the grimoire
        </label>
        {summaryShown && <Slider label="Size" setting="summaryScale" min={0.7} max={1.8} />}
      </Field>
      <Field label="Night order">
        <label className="check">
          <input
            type="checkbox"
            checked={nightBadges}
            onChange={(event) => set({ nightBadges: event.target.checked })}
          />
          Show the night order in the grimoire
        </label>
      </Field>

      {/* Only a pointer can hover at the top edge to bring a hidden bar back. */}
      {!touch && !compact && (
        <Field label="Toolbar">
          <label className="check">
            <input type="checkbox" checked={hideBar} onChange={(event) => set({ hideBar: event.target.checked })} />
            Auto-hide the toolbar
          </label>
        </Field>
      )}

      {!touch && (
        <>
          <div className="row">
            <h3 className="grow">Hotkeys</h3>
            <button className="ghost" disabled={Object.keys(overrides).length === 0} onClick={resetBindings}>
              Reset all
            </button>
          </div>
          {/* Side by side where there is the width for it; a group is never split between the two. */}
          <div className="key-groups">
            {GROUPS.map((group) => (
              <section key={group}>
                <h4>{group}</h4>
                <table className="keys">
                  <tbody>
                    {ACTIONS.filter((action) => action.group === group && offered(action.id, has)).map((action) => {
                      const clash = clashes[action.id];
                      return (
                        <tr key={action.id}>
                          <td>{labelOf(action.id, has)}</td>
                          <td>
                            <button
                              className="key"
                              data-on={capturing === action.id || undefined}
                              data-clash={!!clash || undefined}
                              onClick={() => setCapture(capturing === action.id ? null : action.id)}
                            >
                              {capturing === action.id ? 'Press a key…' : formatBinding(bindings[action.id], isMac)}
                            </button>
                          </td>
                          <td className="small">
                            {clash && (
                              <span className="error">Also {clash.map((id) => labelOf(id, has)).join(', ')}</span>
                            )}
                          </td>
                          <td>
                            <button
                              className="ghost"
                              disabled={!(action.id in overrides)}
                              onClick={() => resetBinding(action.id)}
                            >
                              Reset
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        </>
      )}

      <h3>Accessibility</h3>
      <Field label="Colour">
        <label className="check">
          <input type="checkbox" checked={shapes} onChange={(event) => set({ shapes: event.target.checked })} />
          Colour vision deficiency mode
        </label>
        <p className="muted small">Adds visual indicators for character types and alignments</p>
      </Field>
      <Field label="Contrast">
        <label className="check">
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(event) => set({ highContrast: event.target.checked })}
          />
          High contrast
        </label>
      </Field>
      <Field label="Motion">
        <label className="check">
          <input
            type="checkbox"
            checked={reduceMotion}
            onChange={(event) => set({ reduceMotion: event.target.checked })}
          />
          Reduce motion
        </label>
        <p className="muted small">Removes louder animations such as token flips and nudges</p>
      </Field>
    </Modal>
  );
};
