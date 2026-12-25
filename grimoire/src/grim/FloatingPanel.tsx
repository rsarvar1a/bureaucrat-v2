import { useRef, type PointerEvent, type ReactNode } from 'react';
import { useCompact } from '../store/screen';
import { useSettings, type PanelId, type Side } from '../store/settings';
import { clampWidth, PANEL_WIDTH } from './panels';

type Props = {
  id: PanelId;
  /** The edge it is docked at, and whether at the top of it or the bottom. */
  side: Side;
  dock?: 'bottom';
  title: ReactNode;
  label: string;
  /** What stays put above the body while it scrolls: a strip of tabs. */
  bar?: ReactNode;
  children: ReactNode;
};

/**
 * A panel beside the ring. It starts docked at its own edge; dragged by its header it floats
 * wherever it is put, dragged by an edge it is made wider or narrower, and it folds away to a tab
 * at the edge, coming back where and as wide as it was.
 */
export const FloatingPanel = ({ id, side, dock, title, label, children, bar }: Props) => {
  const panel = useSettings((state) => state.panels[id]);
  const setPanel = useSettings((state) => state.setPanel);
  const ref = useRef<HTMLElement>(null);
  const grip = useRef<{ dx: number; dy: number } | null>(null);
  const sizing = useRef<{ edge: Side; x: number; width: number; left: number | null } | null>(null);

  const compact = useCompact();

  // On a small screen a panel is a sheet across the foot of it, put up and away from the dock:
  // nothing to drag, nothing to resize, and no tab.
  if (compact) {
    if (!panel.open) return null;
    return (
      <aside className="panel" data-compact>
        <header className="panel-head">
          <h4>{title}</h4>
          <button
            className="ghost"
            onClick={() => setPanel(id, { open: false })}
            title="Fold away"
            aria-label="Fold away"
          >
            –
          </button>
        </header>
        {bar}
        <div className="panel-body">{children}</div>
      </aside>
    );
  }

  if (!panel.open) {
    return (
      <button className="panel-tab" data-side={side} data-dock={dock} onClick={() => setPanel(id, { open: true })}>
        {label}
      </button>
    );
  }

  const down = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    const box = ref.current!.getBoundingClientRect();
    grip.current = { dx: event.clientX - box.left, dy: event.clientY - box.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const element = ref.current;
    const stage = element?.offsetParent?.getBoundingClientRect();
    if (!grip.current || !element || !stage) return;
    const x = Math.min(Math.max(0, event.clientX - stage.left - grip.current.dx), stage.width - element.offsetWidth);
    const y = Math.min(Math.max(0, event.clientY - stage.top - grip.current.dy), stage.height - 40);
    setPanel(id, { at: { x, y } });
  };

  // A docked panel is held at its outer edge, so only the inner one is there to drag.
  const edges: Side[] = panel.at ? ['left', 'right'] : [side === 'left' ? 'right' : 'left'];

  const resize = (edge: Side) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      sizing.current = { edge, x: event.clientX, width: ref.current!.offsetWidth, left: panel.at?.x ?? null };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.preventDefault();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = sizing.current;
      const stage = ref.current?.offsetParent?.getBoundingClientRect();
      if (!from || !stage) return;
      const dx = event.clientX - from.x;
      const width = clampWidth(from.width + (edge === 'right' ? dx : -dx), stage.width);
      // A floating panel dragged by its left edge keeps its right edge where it was.
      const at =
        edge === 'left' && from.left !== null && panel.at
          ? { ...panel.at, x: Math.max(0, from.left + from.width - width) }
          : panel.at;
      setPanel(id, { width, at });
    },
    onPointerUp: () => (sizing.current = null),
    onPointerCancel: () => (sizing.current = null),
    onDoubleClick: () => setPanel(id, { width: undefined }),
  });

  return (
    <aside
      ref={ref}
      className="panel"
      data-panel={id}
      data-side={side}
      data-dock={dock}
      data-floating={panel.at ? true : undefined}
      style={{
        width: panel.width ?? PANEL_WIDTH[id],
        ...(panel.at
          ? {
              left: `min(${panel.at.x}px, calc(100% - 3rem))`,
              top: `min(${panel.at.y}px, calc(100% - 3rem))`,
              right: 'auto',
              // Wherever it is put, it ends above the bottom edge and scrolls inside itself.
              maxHeight: `calc(100% - ${panel.at.y}px - 12px)`,
            }
          : {}),
      }}
    >
      <header
        className="panel-head"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (grip.current = null)}
        onPointerCancel={() => (grip.current = null)}
        title="Drag to move"
      >
        <h4>{title}</h4>
        {panel.at && (
          <button className="ghost" onClick={() => setPanel(id, { at: null })} title="Back to the edge">
            {side === 'left' ? '⇤' : '⇥'}
          </button>
        )}
        <button
          className="ghost"
          onClick={() => setPanel(id, { open: false })}
          title="Fold away"
          aria-label="Fold away"
        >
          –
        </button>
      </header>
      {bar}
      <div className="panel-body">{children}</div>
      {edges.map((edge) => (
        <div key={edge} className="panel-edge" data-edge={edge} title="Drag to resize" {...resize(edge)} />
      ))}
    </aside>
  );
};
