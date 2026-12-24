import { useEffect, useMemo, useState } from 'react';
import { useTouch } from '../store/screen';
import { Field, Segmented } from '../components/Controls';
import { REMINDER_GAP } from '../game/layout';
import { Modal } from '../components/Modal';
import { ACTIONS, together, type ActionId } from '../hotkeys/actions';
import { bindingOf, conflicts, formatBinding } from '../hotkeys/bindings';
import { isMac, useBindings } from '../store/hooks';
import { customFrom, touched } from '../game/theme';
import { useSettings } from '../store/settings';
import { ThemeEditor } from './ThemeEditor';
import { useUi } from '../store/ui';

const GROUPS = [...new Set(ACTIONS.map((action) => action.group))];
const LABEL = Object.fromEntries(ACTIONS.map((action) => [action.id, action.label])) as Record<ActionId, string>;

/** Settings: the keys, first of all. Click a key and press another to rebind it. */
type Sized = 'tokenScale' | 'reminderScale' | 'tokenSpacing' | 'reminderGap';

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
};

/** One of the ring's measures. */
const Slider = ({ label, setting, min, max, initial = 1, format = percent }: SliderProps) => {
  const value = useSettings((state) => state[setting]);
  const set = useSettings((state) => state.set);
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={0.05}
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
  const {
    bindings: overrides,
    bind,
    resetBinding,
    resetBindings,
    theme,
    custom,
    nightBadges,
    hideBar,
    set,
  } = useSettings();
  const setCapturing = useUi((state) => state.setCapturing);
  const bindings = useBindings();
  const clashes = useMemo(() => conflicts(bindings, together), [bindings]);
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
    <Modal
      title="Settings"
      size="broad"
      footer={
        <p className="muted small">
          This is an unofficial tool. Blood on the Clocktower, its characters and their artwork are trademarks and
          property of The Pandemonium Institute, used under its Community Created Content Policy; this site is not
          affiliated with or endorsed by it.
        </p>
      }
    >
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
      <Field label="Night order">
        <label className="check">
          <input
            type="checkbox"
            checked={nightBadges}
            onChange={(event) => set({ nightBadges: event.target.checked })}
          />
          Number the tokens in the order they wake
        </label>
      </Field>

      <Field label="Toolbar">
        <label className="check">
          <input type="checkbox" checked={hideBar} onChange={(event) => set({ hideBar: event.target.checked })} />
          Hide it until the pointer is at the top of the page
        </label>
      </Field>

      {!touch && (
        <>
          <div className="row">
            <h3 className="grow">Hotkeys</h3>
            <button className="ghost" disabled={Object.keys(overrides).length === 0} onClick={resetBindings}>
              Reset all
            </button>
          </div>
          {GROUPS.map((group) => (
            <section key={group}>
              <h4>{group}</h4>
              <table className="keys">
                <tbody>
                  {ACTIONS.filter((action) => action.group === group).map((action) => {
                    const clash = clashes[action.id];
                    return (
                      <tr key={action.id}>
                        <td>{action.label}</td>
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
                          {clash && <span className="error">Also {clash.map((id) => LABEL[id]).join(', ')}</span>}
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
        </>
      )}
    </Modal>
  );
};
