import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { create } from 'zustand';
import { useCompact } from '../store/screen';
import { useSettings, type PanelId, type Side } from '../store/settings';
import { clampHeight, clampWidth, PANEL_WIDTH, topUnder } from './panels';

type Props = {
  id: PanelId;
  /** The edge it is docked at, and whether at the top of it or the bottom. */
  side: Side;
  dock?: 'bottom';
  /** The panel it is docked under, at the same edge: it begins where that one ends. */
  under?: PanelId;
  title: ReactNode;
  label: string;
  /** What stays put above the body while it scrolls: a strip of tabs. */
  bar?: ReactNode;
  children: ReactNode;
};

/**
 * How tall each panel stands at its edge just now, folded to a tab or open, and nought when it
 * floats or is not there: what a panel docked under it has to clear. Measured, not reckoned, since
 * a panel is as tall as what is in it.
 */
const useDocked = create<Partial<Record<PanelId, number>>>()(() => ({}));

/** Which sides of a panel a handle moves: an edge is one, a corner two. */
type Handle = { h?: Side; v?: 'top' | 'bottom' };
const nameOf = (handle: Handle) => [handle.v, handle.h].filter(Boolean).join('-');

/**
 * A panel beside the ring. It starts docked at its own edge; dragged by its header it floats
 * wherever it is put, dragged by an edge or a corner it is made wider, narrower, taller or
 * shorter, and it folds away to a tab at the edge, coming back where and as large as it was.
 */
export const FloatingPanel = ({ id, side, dock, under, title, label, children, bar }: Props) => {
  const panel = useSettings((state) => state.panels[id]);
  const setPanel = useSettings((state) => state.setPanel);
  const ref = useRef<HTMLElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const grip = useRef<{ dx: number; dy: number } | null>(null);
  const sizing = useRef<{ x: number; y: number; width: number; height: number; left: number | null } | null>(null);

  const compact = useCompact();
  const floating = panel.at !== null;
  const above = useDocked((state) => (under ? (state[under] ?? 0) : 0));
  const top = under && !dock ? topUnder(above) : undefined;

  // What stands at the edge, the panel or its tab, says how tall it is to whatever is docked under it.
  useLayoutEffect(() => {
    const element = panel.open ? ref.current : tab.current;
    if (compact || !element || (panel.open && floating)) return;
    const say = () => useDocked.setState({ [id]: element.offsetHeight });
    say();
    const watch = new ResizeObserver(say);
    watch.observe(element);
    return () => {
      watch.disconnect();
      useDocked.setState({ [id]: 0 });
    };
  }, [id, compact, panel.open, floating]);

  // On a small screen a panel is a sheet across the foot of it, put up and away from the dock:
  // nothing to drag, nothing to resize, and no tab.
  if (compact) {
    if (!panel.open) return null;
    return (
      <aside className="panel" data-panel={id} data-compact>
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
      <button
        ref={tab}
        className="panel-tab"
        data-panel={id}
        data-side={side}
        data-dock={dock}
        style={top === undefined ? undefined : { top }}
        onClick={() => setPanel(id, { open: true })}
      >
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

  // A docked panel is held at its outer edge and at the top or the foot of it, so only the sides
  // away from those are there to drag; a floating one is held by its top, where its header is.
  const inner: Side = side === 'left' ? 'right' : 'left';
  const free: 'top' | 'bottom' = !floating && dock === 'bottom' ? 'top' : 'bottom';
  const sides: Side[] = floating ? ['left', 'right'] : [inner];
  const handles: Handle[] = [...sides.map((h) => ({ h })), { v: free }, ...sides.map((h) => ({ h, v: free }))];

  const resize = (handle: Handle) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      const element = ref.current!;
      sizing.current = {
        x: event.clientX,
        y: event.clientY,
        width: element.offsetWidth,
        height: element.offsetHeight,
        left: panel.at?.x ?? null,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.preventDefault();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = sizing.current;
      const element = ref.current;
      const stage = element?.offsetParent?.getBoundingClientRect();
      if (!from || !element || !stage) return;
      const patch: { width?: number; height?: number; at?: { x: number; y: number } | null } = {};
      if (handle.h) {
        const dx = event.clientX - from.x;
        patch.width = clampWidth(from.width + (handle.h === 'right' ? dx : -dx), stage.width);
        // A floating panel dragged by its left edge keeps its right edge where it was.
        if (handle.h === 'left' && from.left !== null && panel.at)
          patch.at = { ...panel.at, x: Math.max(0, from.left + from.width - patch.width) };
      }
      if (handle.v) {
        const dy = event.clientY - from.y;
        const box = element.getBoundingClientRect();
        // What there is to grow into: down to the foot of the page, or up to the top of it.
        const room = handle.v === 'bottom' ? stage.bottom - box.top : box.bottom - stage.top;
        patch.height = clampHeight(from.height + (handle.v === 'bottom' ? dy : -dy), room);
      }
      setPanel(id, patch);
    },
    onPointerUp: () => (sizing.current = null),
    onPointerCancel: () => (sizing.current = null),
    // Back to its own: as wide as it comes, as tall as what is in it.
    onDoubleClick: () =>
      setPanel(id, { ...(handle.h ? { width: undefined } : {}), ...(handle.v ? { height: undefined } : {}) }),
  });

  return (
    <aside
      ref={ref}
      className="panel"
      data-panel={id}
      data-side={side}
      data-dock={dock}
      data-floating={floating || undefined}
      data-sized={panel.height ? '' : undefined}
      style={{
        width: panel.width ?? PANEL_WIDTH[id],
        height: panel.height,
        ...(panel.at
          ? {
              left: `min(${panel.at.x}px, calc(100% - 3rem))`,
              top: `min(${panel.at.y}px, calc(100% - 3rem))`,
              right: 'auto',
              // Wherever it is put, it ends above the bottom edge and scrolls inside itself.
              maxHeight: `calc(100% - ${panel.at.y}px - 12px)`,
            }
          : top !== undefined
            ? { top, maxHeight: `calc(100% - ${top}px - 12px)` }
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
      {handles.map((handle) => (
        <div
          key={nameOf(handle)}
          className="panel-edge"
          data-edge={nameOf(handle)}
          title="Drag to resize; double-click to reset"
          {...resize(handle)}
        />
      ))}
    </aside>
  );
};
