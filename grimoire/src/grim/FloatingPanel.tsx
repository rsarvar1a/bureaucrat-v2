import { useRef, type PointerEvent, type ReactNode } from 'react';
import { useSettings, type Side } from '../store/settings';
import { clampWidth, PANEL_WIDTH } from './panels';

type Props = { side: Side; title: ReactNode; label: string; children: ReactNode };

/**
 * A panel beside the ring. It starts docked at its own edge; dragged by its header it floats
 * wherever it is put, dragged by an edge it is made wider or narrower, and it folds away to a tab
 * at the edge, coming back where and as wide as it was.
 */
export const FloatingPanel = ({ side, title, label, children }: Props) => {
  const panel = useSettings((state) => state.panels[side]);
  const setPanel = useSettings((state) => state.setPanel);
  const ref = useRef<HTMLElement>(null);
  const grip = useRef<{ dx: number; dy: number } | null>(null);
  const sizing = useRef<{ edge: Side; x: number; width: number; left: number | null } | null>(null);

  if (!panel.open) {
    return (
      <button className="panel-tab" data-side={side} onClick={() => setPanel(side, { open: true })}>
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
    setPanel(side, { at: { x, y } });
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
      setPanel(side, { width, at });
    },
    onPointerUp: () => (sizing.current = null),
    onPointerCancel: () => (sizing.current = null),
    onDoubleClick: () => setPanel(side, { width: undefined }),
  });

  return (
    <aside
      ref={ref}
      className="panel"
      data-side={side}
      data-floating={panel.at ? true : undefined}
      style={{
        width: panel.width ?? PANEL_WIDTH[side],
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
          <button className="ghost" onClick={() => setPanel(side, { at: null })} title="Back to the edge">
            {side === 'left' ? '⇤' : '⇥'}
          </button>
        )}
        <button
          className="ghost"
          onClick={() => setPanel(side, { open: false })}
          title="Fold away"
          aria-label="Fold away"
        >
          –
        </button>
      </header>
      <div className="panel-body">{children}</div>
      {edges.map((edge) => (
        <div key={edge} className="panel-edge" data-edge={edge} title="Drag to resize" {...resize(edge)} />
      ))}
    </aside>
  );
};
