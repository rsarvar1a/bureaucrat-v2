import { useEffect, useMemo, useState } from 'react';
import { Field } from '../components/Controls';
import { Modal } from '../components/Modal';
import { ACTIONS, type ActionId } from '../hotkeys/actions';
import { bindingOf, conflicts, formatBinding } from '../hotkeys/bindings';
import { isMac, useBindings } from '../store/hooks';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';

const GROUPS = [...new Set(ACTIONS.map((action) => action.group))];
const LABEL = Object.fromEntries(ACTIONS.map((action) => [action.id, action.label])) as Record<ActionId, string>;

/** Settings: the keys, first of all. Click a key and press another to rebind it. */
export const SettingsPane = () => {
  const { bindings: overrides, bind, resetBinding, resetBindings, tokenScale, nightBadges, set } = useSettings();
  const setCapturing = useUi((state) => state.setCapturing);
  const bindings = useBindings();
  const clashes = useMemo(() => conflicts(bindings), [bindings]);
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
      size="wide"
      footer={
        <p className="muted small">
          This is an unofficial tool. Blood on the Clocktower, its characters and their artwork are trademarks and
          property of The Pandemonium Institute, used under its Community Created Content Policy; this site is not
          affiliated with or endorsed by it.
        </p>
      }
    >
      <h3>Grimoire</h3>
      <Field label="Token size">
        <input
          type="range"
          min={0.6}
          max={1.4}
          step={0.05}
          value={tokenScale}
          onChange={(event) => set({ tokenScale: Number(event.target.value) })}
        />
        <span className="muted">{Math.round(tokenScale * 100)}%</span>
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

      <div className="row">
        <h3 className="grow">Hotkeys</h3>
        <button className="ghost" disabled={Object.keys(overrides).length === 0} onClick={resetBindings}>
          Reset all
        </button>
      </div>
      <p className="muted small">
        Click a key, then press the new one. Esc cancels; Backspace leaves the action with no key.
      </p>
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
    </Modal>
  );
};
