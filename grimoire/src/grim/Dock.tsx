import { useEffect } from 'react';
import { useGame } from '../store/games';
import { useHas } from '../store/hooks';
import { useSettings, type PanelId } from '../store/settings';

const ALL: { id: PanelId; label: string; secret: boolean }[] = [
  { id: 'left', label: 'Tokens', secret: true },
  { id: 'right', label: 'Sheet', secret: false },
  { id: 'notes', label: 'Notes', secret: true },
];

/**
 * The foot of a small screen: the three panels, under the thumb. There a panel is a sheet across
 * the whole width, so only one is up at a time: choosing one puts the others away.
 */
export const Dock = () => {
  const panels = useSettings((state) => state.panels);
  const setPanel = useSettings((state) => state.setPanel);
  const shown = useGame().grimShown;
  const has = useHas();
  // The left panel is the rulepack's trays, called what it calls them; a pack with none has no such panel.
  const tray = has.bluffs ?? has.extras;
  const PANELS = ALL.filter((panel) => panel.id !== 'left' || tray !== null).map((panel) =>
    panel.id === 'left' && tray ? { ...panel, label: tray } : panel,
  );
  const up = PANELS.filter((panel) => panels[panel.id].open).map((panel) => panel.id);

  const show = (id: PanelId | null) => PANELS.forEach((panel) => setPanel(panel.id, { open: panel.id === id }));

  // Come from a wide screen with several open, all but one are put away.
  const several = up.length > 1;
  useEffect(() => {
    if (several) show(up[0] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [several]);

  return (
    <nav className="dock" aria-label="Panels">
      {PANELS.map((panel) => (
        <button
          key={panel.id}
          data-on={panels[panel.id].open || undefined}
          aria-pressed={panels[panel.id].open}
          disabled={panel.secret && !shown}
          onClick={() => show(panels[panel.id].open ? null : panel.id)}
        >
          {panel.label}
        </button>
      ))}
    </nav>
  );
};
