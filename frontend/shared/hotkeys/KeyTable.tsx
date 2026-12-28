// The table of hotkeys in a site's Settings: click a key and press another to rebind it.

import { useEffect, useState } from 'react';
import { bindingOf, formatBinding, type Binding, type Overrides } from './bindings';

type Props<Id extends string> = {
  /** The actions, group by group, as they are to be listed. */
  groups: { name: string; rows: { id: Id; label: string }[] }[];
  /** Every action's key in force, what the user has changed, and which share a key they may not. */
  bindings: Record<Id, Binding | null>;
  overrides: Overrides;
  clashes: Partial<Record<Id, Id[]>>;
  labelOf: (id: Id) => string;
  mac: boolean;
  bind: (id: Id, binding: Binding | null) => void;
  reset: (id: Id) => void;
  resetAll: () => void;
  /** Told while a row waits for its key, so the site's own listener stands down. */
  onCapturing: (capturing: boolean) => void;
};

export const KeyTable = <Id extends string>({
  groups,
  bindings,
  overrides,
  clashes,
  labelOf,
  mac,
  bind,
  reset,
  resetAll,
  onCapturing,
}: Props<Id>) => {
  const [capturing, setCapture] = useState<Id | null>(null);

  // While a row waits for its key, every key press is that row's: Escape gives up, Backspace
  // or Delete leaves the action with no key, anything else is the new binding.
  useEffect(() => {
    onCapturing(capturing !== null);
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
      onCapturing(false);
    };
  }, [capturing, bind, onCapturing]);

  return (
    <>
      <div className="row">
        <h3 className="grow">Hotkeys</h3>
        <button className="ghost" disabled={Object.keys(overrides).length === 0} onClick={resetAll}>
          Reset all
        </button>
      </div>
      {/* Side by side where there is the width for it; a group is never split between the two. */}
      <div className="key-groups">
        {groups.map((group) => (
          <section key={group.name}>
            <h4>{group.name}</h4>
            <table className="keys">
              <tbody>
                {group.rows.map((action) => {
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
                          {capturing === action.id ? 'Press a key…' : formatBinding(bindings[action.id], mac)}
                        </button>
                      </td>
                      <td className="small">
                        {clash && <span className="error">Also {clash.map(labelOf).join(', ')}</span>}
                      </td>
                      <td>
                        <button className="ghost" disabled={!(action.id in overrides)} onClick={() => reset(action.id)}>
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
  );
};
