// The frame round the timeline: three docks of panels drawn as the grimoire draws its own, a card
// each with its name on it. A dock is a tree of them, split side by side or one above another, each
// a group of panels as tabs; it is pinned beside the timeline or floats over it. A panel is folded
// away to a tab at its edge, and dragged by its name: onto a card's middle to join its tabs, onto an
// edge of it to split it there, onto an empty edge of the window to open that dock.

import { useEffect, useRef, useState, type ComponentType, type DragEvent } from 'react';
import {
  DOCKS,
  dockOf,
  PANELS,
  PANEL_NAMES,
  drawn,
  groupsOf,
  panelsIn,
  squeezed,
  type DockId,
  type Edge,
  type Group,
  type Layout,
  type Node,
  type PanelId,
} from '../layout/model';
import { useLayout } from '../layout/store';
import { Assistant } from './Assistant';
import { Inspector } from './Inspector';
import { NightOrder } from './Night';
import { Script } from './Script';
import { PinIcon } from './Icons';
import { Handle } from './Split';
import { Timeline } from './Timeline';
import { Variations } from './Variations';

const BODY: Record<PanelId, ComponentType> = {
  state: Inspector,
  script: Script,
  night: NightOrder,
  variations: Variations,
  assistant: Assistant,
};
/** Whether a panel is on the page at all: showing, or a tab of a pane that is. */
const inView = (layout: Layout, panel: PanelId): boolean =>
  groupsOf(drawn(layout, dockOf(layout, panel))).some((g) => g.panels.includes(panel));

/** What makes a tab something to drag: the same on a rail and on a pane's own strip. */
const useDrag = (panel: PanelId) => {
  const setDragging = useLayout((s) => s.setDragging);
  return {
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData('text/plain', panel);
      e.dataTransfer.effectAllowed = 'move';
      // After the browser has taken its picture of the tab: the drop zones change the page.
      setTimeout(() => setDragging(panel), 0);
    },
    onDragEnd: () => setDragging(null),
  };
};

/** A panel that is not in view, as the grimoire folds one away: its name up the edge, pressed to bring it back. */
const EdgeTab = ({ panel }: { panel: PanelId }) => {
  const reveal = useLayout((s) => s.reveal);
  return (
    <button
      className="edge-tab"
      data-panel={panel}
      title={PANEL_NAMES[panel] + ' (' + (PANELS.indexOf(panel) + 1) + '). Drag it onto a panel or an edge to move it.'}
      onClick={() => reveal(panel)}
      {...useDrag(panel)}
    >
      {PANEL_NAMES[panel]}
    </button>
  );
};

const Rail = ({ dock }: { dock: DockId }) => {
  const away = useLayout((s) =>
    panelsIn(s.layout.docks[dock])
      .filter((panel) => !inView(s.layout, panel))
      .join(),
  );
  if (!away) return null;
  return (
    <nav className={'rail ' + dock} aria-label={'Panels folded away on the ' + dock}>
      {(away.split(',') as PanelId[]).map((panel) => (
        <EdgeTab key={panel} panel={panel} />
      ))}
    </nav>
  );
};

const HeadTab = ({ panel, on }: { panel: PanelId; on: boolean }) => {
  const reveal = useLayout((s) => s.reveal);
  return (
    <button
      className="panel-title"
      data-panel={panel}
      data-on={on || undefined}
      title="Drag onto a panel or an edge to move it"
      onClick={() => reveal(panel)}
      {...useDrag(panel)}
    >
      {PANEL_NAMES[panel]}
    </button>
  );
};

/** Which part of a pane the pointer is over: near an edge, that edge; otherwise its middle. */
const edgeAt = (event: DragEvent, box: DOMRect): Edge => {
  const x = (event.clientX - box.left) / box.width,
    y = (event.clientY - box.top) / box.height;
  const nearX = Math.min(x, 1 - x),
    nearY = Math.min(y, 1 - y);
  if (Math.min(nearX, nearY) > 0.28) return 'centre';
  return nearX < nearY ? (x < 0.5 ? 'left' : 'right') : y < 0.5 ? 'top' : 'bottom';
};

const GroupPane = ({ group, dock, forced }: { group: Group; dock: DockId; forced: boolean }) => {
  const floating = useLayout((s) => s.layout.docks[dock].floating),
    dragging = useLayout((s) => s.dragging);
  const { setFloating, press, dropOn, setDragging } = useLayout.getState();
  const [edge, setEdge] = useState<Edge | null>(null);
  const Body = BODY[group.active];
  // Dragged over its own pane, a panel alone in it has nowhere to go.
  const takes = dragging && !(group.panels.length === 1 && group.panels[0] === dragging);
  return (
    <section className="panel" data-group={group.active}>
      <header className="panel-head">
        <div className="panel-titles">
          {group.panels.map((panel) => (
            <HeadTab key={panel} panel={panel} on={panel === group.active} />
          ))}
        </div>
        <button
          className="ghost"
          data-action="float"
          disabled={forced && !floating}
          aria-label={floating || forced ? 'Pin beside the timeline' : 'Float over the timeline'}
          title={
            forced && !floating
              ? 'Floating while the window is too narrow to pin it'
              : floating
                ? 'Pin this edge beside the timeline'
                : 'Float this edge over the timeline'
          }
          onClick={() => setFloating(dock, !floating)}
        >
          <PinIcon off={floating || forced} />
        </button>
        <button
          className="ghost"
          data-action="fold"
          title="Fold away"
          aria-label="Fold away"
          onClick={() => press(group.active)}
        >
          –
        </button>
      </header>
      <div className="panel-body" data-panel={group.active}>
        <Body />
      </div>
      {takes && (
        <div
          className="dropper"
          data-edge={edge ?? undefined}
          onDragOver={(e) => {
            e.preventDefault();
            const at = edgeAt(e, e.currentTarget.getBoundingClientRect());
            // A panel already among these tabs can only be split out, not joined again.
            setEdge(at === 'centre' && group.panels.includes(dragging) ? null : at);
          }}
          onDragLeave={() => setEdge(null)}
          onDrop={(e) => {
            e.preventDefault();
            const at = edgeAt(e, e.currentTarget.getBoundingClientRect());
            dropOn(dragging, group.active, at);
            setDragging(null);
            setEdge(null);
          }}
        >
          {edge && <div className="dropper-mark">{edge === 'centre' ? 'Add as a tab' : 'Split ' + edge}</div>}
        </div>
      )}
    </section>
  );
};

/** Whether anything under a node is to be drawn (not put away by the hide key). */
const useAway = () => {
  const hidden = useLayout((s) => s.layout.hidden),
    hideGroup = useLayout((s) => s.layout.hideGroup);
  const seen = (node: Node): boolean =>
    node.kind === 'group' ? !(hidden && hideGroup.includes(node.active)) : node.children.some(seen);
  return seen;
};

const NodeView = ({ node, dock, forced, path }: { node: Node; dock: DockId; forced: boolean; path: number[] }) => {
  const slide = useLayout((s) => s.slide),
    seen = useAway(),
    box = useRef<HTMLDivElement>(null);
  if (node.kind === 'group') return <GroupPane group={node} dock={dock} forced={forced} />;
  const shown = node.children.map((child, n) => ({ child, n })).filter(({ child }) => seen(child));
  const total = shown.reduce((sum, { n }) => sum + (node.sizes[n] ?? 0), 0) || 1;
  return (
    <div className="splitbox" data-dir={node.dir} ref={box}>
      {shown.map(({ child, n }, k) => {
        const next = shown[k + 1];
        return [
          <div key={n} className="slot" data-slot={n} style={{ flex: ((node.sizes[n] ?? 0) / total) * 100 + ' 1 0' }}>
            <NodeView node={child} dock={dock} forced={forced} path={[...path, n]} />
          </div>,
          next && (
            <Handle
              key={'h' + n}
              way={node.dir === 'row' ? 'row' : 'column'}
              label="Resize the panes"
              done={() => undefined}
              move={(event) => {
                const a = box.current?.querySelector(':scope > [data-slot="' + n + '"]')?.getBoundingClientRect();
                const b = box.current?.querySelector(':scope > [data-slot="' + next.n + '"]')?.getBoundingClientRect();
                if (!a || !b) return;
                slide(
                  dock,
                  path,
                  n,
                  next.n,
                  node.dir === 'row'
                    ? (event.clientX - a.left) / (b.right - a.left)
                    : (event.clientY - a.top) / (b.bottom - a.top),
                );
              }}
            />
          ),
        ];
      })}
    </div>
  );
};

const DockPane = ({ dock, forced }: { dock: DockId; forced: boolean }) => {
  const root = useLayout((s) => s.layout.docks[dock].root),
    any = useLayout((s) => !!drawn(s.layout, dock));
  const size = useLayout((s) => s.layout.docks[dock].size),
    floating = useLayout((s) => s.layout.docks[dock].floating),
    setSize = useLayout((s) => s.setSize);
  const box = useRef<HTMLElement>(null);
  if (!root || !any) return null;
  const move = (event: PointerEvent) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    setSize(
      dock,
      dock === 'left'
        ? event.clientX - rect.left
        : dock === 'right'
          ? rect.right - event.clientX
          : rect.bottom - event.clientY,
    );
  };
  const handle = (
    <Handle
      way={dock === 'bottom' ? 'column' : 'row'}
      label={'Resize the ' + dock + ' dock'}
      move={move}
      done={() => undefined}
    />
  );
  return (
    <aside
      ref={box}
      className={'dock ' + dock + (floating || forced ? ' floating' : '')}
      data-dock={dock}
      style={dock === 'bottom' ? { height: size } : { width: size }}
    >
      {dock !== 'left' && handle}
      <div className="dock-main">
        <NodeView node={root} dock={dock} forced={forced} path={[]} />
      </div>
      {dock === 'left' && handle}
    </aside>
  );
};

export const Shell = () => {
  const layout = useLayout((s) => s.layout),
    dragging = useLayout((s) => s.dragging),
    place = useLayout((s) => s.place),
    setDragging = useLayout((s) => s.setDragging);
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  // A pinned dock that would leave the timeline too little floats for as long as that is so.
  const forced = squeezed(layout, width);
  const floats = (dock: DockId) => layout.docks[dock].floating || forced.includes(dock);
  return (
    <main className="shell">
      <Rail dock="left" />
      <div className="stage">
        {!floats('left') && <DockPane dock="left" forced={false} />}
        <div className="centre">
          <Timeline />
          <DockPane dock="bottom" forced={false} />
          <Rail dock="bottom" />
        </div>
        {!floats('right') && <DockPane dock="right" forced={false} />}
        {floats('left') && <DockPane dock="left" forced={forced.includes('left')} />}
        {floats('right') && <DockPane dock="right" forced={forced.includes('right')} />}
        {dragging &&
          // An open dock is dropped into by its panes; these are for the docks with nothing showing.
          DOCKS.filter((dock) => !drawn(layout, dock)).map((dock) => (
            <div
              key={dock}
              className={'zone ' + dock}
              data-zone={dock}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                place(dragging, dock);
                setDragging(null);
              }}
            >
              {PANEL_NAMES[dragging]} to the {dock}
            </div>
          ))}
      </div>
      <Rail dock="right" />
    </main>
  );
};
