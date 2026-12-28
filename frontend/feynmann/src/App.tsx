import { useEffect, useMemo, type ReactNode } from 'react';
import { effective, formatBinding } from '@shared/hotkeys/bindings';
import { useTheme } from '@shared/theme/wear';
import { ACTIONS, isMac, onKey, run, type ActionId } from './hotkeys/actions';
import { PANELS, PANEL_NAMES, isShown } from './layout/model';
import { useLayout } from './layout/store';
import { keepDefaults } from './library/defaults';
import { useSettings } from './settings/store';
import { useStore } from './store';
import { Kbd } from './ui/Controls';
import { GearIcon, RedoIcon, UndoIcon } from './ui/Icons';
import { Import } from './ui/Import';
import { Palette } from './ui/Palette';
import { Library } from './ui/Library';
import { NoPack, UpdateHint } from './ui/Rulepacks';
import { Settings } from './ui/Settings';
import { Shell } from './ui/Shell';

type ToolProps = {
  action: ActionId;
  keys: string;
  on?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  children: string;
};

/** A button of the bar, as the grimoire's are: its words and its key, or a picture with both in the tooltip. */
const Tool = ({ action, keys, on, disabled, icon, children }: ToolProps) =>
  icon ? (
    <button
      className="tool tool-icon"
      data-action={action}
      data-on={on || undefined}
      disabled={disabled}
      onClick={() => run(action)}
      aria-label={children}
      title={keys === '—' ? children : children + ' (' + keys + ')'}
    >
      {icon}
    </button>
  ) : (
    <button
      className="tool"
      data-action={action}
      data-on={on || undefined}
      disabled={disabled}
      onClick={() => run(action)}
    >
      <span>{children}</span>
      <Kbd>{keys === '—' ? '' : keys}</Kbd>
    </button>
  );

export const App = () => {
  const pack = useStore((s) => s.pack),
    ready = useStore((s) => s.packState === 'ready'),
    name = useStore((s) => s.scenarios[s.currentId]?.name ?? ''),
    tree = useStore((s) => s.tree);
  const layout = useLayout((s) => s.layout),
    pane = useLayout((s) => s.pane),
    palette = useLayout((s) => s.palette !== null);
  const theme = useSettings((s) => s.theme),
    custom = useSettings((s) => s.custom),
    overrides = useSettings((s) => s.bindings);
  const node = tree.nodes[tree.cursor]!;
  // A theme here carries no stylesheet of the user's own: the page holds their API key.
  useTheme(theme, custom, { stylesheet: false });
  const keys = useMemo(() => {
    const bound = effective(ACTIONS, overrides);
    return (id: ActionId) => formatBinding(bound[id], isMac);
  }, [overrides]);

  useEffect(keepDefaults, []);
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <header className="toolbar" data-pack={pack.id}>
        <div className="tools">
          <h1>Feynmann</h1>
          <Tool action="pane.scenario" keys={keys('pane.scenario')} on={pane === 'scenario'}>
            Library
          </Tool>
          <span className="scenario-name" title="The scenario that is open">
            {name}
          </span>
          <UpdateHint />
        </div>
        <div className="tools modes">
          <Tool action="pane.actions.alt" keys={keys('pane.actions')} on={palette}>
            Actions
          </Tool>
        </div>
        <div className="tools">
          {PANELS.map((panel) => (
            <Tool key={panel} action={`panel.${panel}`} keys={keys(`panel.${panel}`)} on={isShown(layout, panel)}>
              {PANEL_NAMES[panel]}
            </Tool>
          ))}
          <Tool action="step.back" keys={keys('step.back')} icon={<UndoIcon />} disabled={!node.parent}>
            Undo
          </Tool>
          <Tool action="step.forward" keys={keys('step.forward')} icon={<RedoIcon />} disabled={!node.main}>
            Redo
          </Tool>
          <Tool action="pane.settings" keys={keys('pane.settings')} icon={<GearIcon />} on={pane === 'settings'}>
            Settings
          </Tool>
        </div>
      </header>
      {ready ? <Shell /> : <NoPack />}
      <Library />
      <Palette />
      <Settings />
      {pane === 'import' && <Import close={() => useLayout.getState().setPane(null)} />}
    </>
  );
};
