// Settings, as the grimoire has them: which theme is worn, where the panels live, and the keys. The
// themes themselves are made and kept in the library; the table of keys is the grimoire's own (`shared/`).

import { useMemo } from 'react';
import { conflicts, effective } from '@shared/hotkeys/bindings';
import { KeyTable } from '@shared/hotkeys/KeyTable';
import { customFrom, touched } from '@shared/theme/theme';
import { ACTIONS, GROUPS, isMac, labelOf, together } from '../hotkeys/actions';
import { DOCKS, PANELS, PANEL_NAMES, dockOf, type DockId } from '../layout/model';
import { useLayout } from '../layout/store';
import { useSettings } from '../settings/store';
import { AssistantSettings } from './AssistantSettings';
import { Check, Field, Segmented } from './Controls';
import { LibraryPick } from '@shared/library/Pick';
import { Modal } from './Modal';
import { openLibrary } from '../library/store';

const EDGES = DOCKS.map((dock) => ({ value: dock, label: dock[0]!.toUpperCase() + dock.slice(1) }));

const Open = () => {
  const layout = useLayout((s) => s.layout);
  const { setPane, place, setGrouped, setFloating, reset, setCapturing } = useLayout.getState();
  const s = useSettings();
  const bindings = useMemo(() => effective(ACTIONS, s.bindings), [s.bindings]),
    clashes = useMemo(() => conflicts(bindings, together), [bindings]);
  return (
    <Modal title="Settings" label="Settings" kind="settings" size="broad" close={() => setPane(null)}>
      <h3>Feynmann</h3>
      <Field label="Theme">
        <Segmented
          label="Theme"
          value={s.theme}
          onChange={(next) => {
            // A theme of one's own starts from whichever was on, until it has been touched.
            if (next === 'custom' && s.theme !== 'custom' && !touched(s.custom)) s.setCustom(customFrom(s.theme));
            s.setTheme(next);
          }}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
      </Field>
      {/* Which of the themes kept is worn; making and changing them is the library's. */}
      <Field label="Custom theme">
        <LibraryPick
          label="Custom theme"
          placeholder="Type to find a theme…"
          none="No theme kept is called that"
          items={s.themes.map((entry) => ({ id: entry.id, name: entry.name, detail: 'on ' + entry.theme.base }))}
          value={s.themeId}
          onPick={(id) => {
            s.pickTheme(id);
            s.setTheme('custom');
          }}
        />
        <button className="ghost" data-action="themes" onClick={() => openLibrary('themes')}>
          Themes…
        </button>
      </Field>

      <div className="row">
        <h3 className="grow">Layout</h3>
        <button className="ghost" data-action="reset-layout" onClick={reset}>
          Reset
        </button>
      </div>
      {PANELS.map((panel) => (
        <div key={panel} className="field" data-panel={panel}>
          <span className="field-label">{PANEL_NAMES[panel]}</span>
          <Segmented<DockId>
            label={'Edge of ' + PANEL_NAMES[panel]}
            options={EDGES}
            value={dockOf(layout, panel)}
            onChange={(dock) => place(panel, dock)}
          />
          <Check checked={layout.hideGroup.includes(panel)} onChange={(on) => setGrouped(panel, on)}>
            In the hide group
          </Check>
        </div>
      ))}
      <Field label="Floating">
        {DOCKS.map((dock) => (
          <Check key={dock} checked={layout.docks[dock].floating} onChange={(on) => setFloating(dock, on)}>
            {dock[0]!.toUpperCase() + dock.slice(1)}
          </Check>
        ))}
      </Field>

      <AssistantSettings />

      <KeyTable
        groups={GROUPS.map((group) => ({
          name: group,
          rows: ACTIONS.filter((action) => action.group === group).map(({ id, label }) => ({ id, label })),
        }))}
        bindings={bindings}
        overrides={s.bindings}
        clashes={clashes}
        labelOf={labelOf}
        mac={isMac}
        bind={s.bind}
        reset={s.resetBinding}
        resetAll={s.resetBindings}
        onCapturing={setCapturing}
      />
    </Modal>
  );
};

export const Settings = () => (useLayout((s) => s.pane === 'settings') ? <Open /> : null);
