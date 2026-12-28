// Where the panels are. Three docks round the timeline (left, right, bottom). A dock is a tree: a
// group of panels shown as tabs, or a split of such trees side by side (row) or one above another
// (column), as an editor's panes are. A dock is pinned (it takes room from the timeline) or floating
// (it lies over it). Pure: the store keeps one of these and the shell draws it.

export const PANELS = ['state', 'script', 'night', 'variations', 'assistant'] as const;
export type PanelId = (typeof PANELS)[number];
export const DOCKS = ['left', 'right', 'bottom'] as const;
export type DockId = (typeof DOCKS)[number];
/** Where on a group a panel is dropped: its middle joins the tabs, an edge splits it on that side. */
export type Edge = 'left' | 'right' | 'top' | 'bottom' | 'centre';

export type Group = { kind: 'group'; panels: PanelId[]; active: PanelId };
export type Split = { kind: 'split'; dir: 'row' | 'column'; children: Node[]; sizes: number[] };
export type Node = Group | Split;
export type Dock = { root: Node | null; open: boolean; floating: boolean; size: number };
export type Layout = {
  docks: Record<DockId, Dock>;
  /** The panels one key puts away and brings back together. */
  hideGroup: PanelId[];
  hidden: boolean;
};

export const PANEL_NAMES: Record<PanelId, string> = {
  state: 'State',
  script: 'Script',
  night: 'Night order',
  variations: 'Variations',
  assistant: 'Assistant',
};

const group = (panels: PanelId[], active: PanelId = panels[0]!): Group => ({ kind: 'group', panels, active });

export const defaultLayout = (): Layout => ({
  docks: {
    left: { root: null, open: false, floating: false, size: 300 },
    right: { root: group(['script', 'night', 'assistant']), open: true, floating: false, size: 380 },
    bottom: { root: group(['state', 'variations']), open: true, floating: false, size: 170 },
  },
  hideGroup: ['state', 'variations'],
  hidden: false,
});

const isPanel = (value: unknown): value is PanelId => PANELS.includes(value as PanelId);
const LIMITS: Record<DockId, [number, number]> = { left: [220, 1100], right: [220, 1100], bottom: [90, 700] };
export const clampSize = (dock: DockId, size: number): number =>
  Math.round(Math.min(LIMITS[dock][1], Math.max(LIMITS[dock][0], size)));

export const groupsOf = (node: Node | null): Group[] =>
  !node ? [] : node.kind === 'group' ? [node] : node.children.flatMap(groupsOf);
export const panelsIn = (dock: Dock): PanelId[] => groupsOf(dock.root).flatMap((g) => g.panels);
export const dockOf = (layout: Layout, panel: PanelId): DockId =>
  DOCKS.find((id) => panelsIn(layout.docks[id]).includes(panel)) ?? 'right';
export const groupOf = (layout: Layout, panel: PanelId): Group | undefined =>
  groupsOf(layout.docks[dockOf(layout, panel)].root).find((g) => g.panels.includes(panel));

/** A tree in its simplest form: no split of one, none nested in another the same way, shares adding to one. */
const tidy = (node: Node | null): Node | null => {
  if (!node || node.kind === 'group') return node && node.panels.length > 0 ? node : null;
  const children: Node[] = [],
    sizes: number[] = [];
  node.children.forEach((raw, n) => {
    const child = tidy(raw),
      share = node.sizes[n] ?? 1 / node.children.length;
    if (!child) return;
    if (child.kind === 'split' && child.dir === node.dir) {
      children.push(...child.children);
      sizes.push(...child.sizes.map((s) => s * share));
    } else {
      children.push(child);
      sizes.push(share);
    }
  });
  if (children.length === 0) return null;
  if (children.length === 1) return children[0]!;
  const total = sizes.reduce((a, b) => a + b, 0);
  return { kind: 'split', dir: node.dir, children, sizes: sizes.map((s) => s / total) };
};

/** The tree with each group passed through `change` (null takes it away). */
const eachGroup = (node: Node | null, change: (g: Group) => Node | null): Node | null => {
  if (!node) return null;
  if (node.kind === 'group') return change(node);
  const kept = node.children
    .map((child, n) => [eachGroup(child, change), node.sizes[n] ?? 1] as const)
    .filter((pair): pair is readonly [Node, number] => !!pair[0]);
  return tidy({ ...node, children: kept.map((pair) => pair[0]), sizes: kept.map((pair) => pair[1]) });
};
const withDock = (layout: Layout, id: DockId, change: Partial<Dock>): Layout => ({
  ...layout,
  docks: { ...layout.docks, [id]: { ...layout.docks[id], ...change } },
});
/** The layout without a panel anywhere; a dock left with nothing closes. */
const lift = (layout: Layout, panel: PanelId): Layout => {
  const id = dockOf(layout, panel);
  if (!panelsIn(layout.docks[id]).includes(panel)) return layout;
  const root = eachGroup(layout.docks[id].root, (g) => {
    const panels = g.panels.filter((p) => p !== panel);
    return panels.length === 0 ? null : group(panels, g.active === panel ? panels[0]! : g.active);
  });
  return withDock(layout, id, { root, open: layout.docks[id].open && !!root });
};

const away = (layout: Layout, g: Group): boolean => layout.hidden && layout.hideGroup.includes(g.active);
/** The part of a dock's tree that is to be drawn: without the groups the hide key has put away. */
export const drawn = (layout: Layout, dock: DockId): Node | null =>
  layout.docks[dock].open ? eachGroup(layout.docks[dock].root, (g) => (away(layout, g) ? null : g)) : null;
/** Whether a panel is in view: the tab showing in its group, in an open dock, and not put away. */
export const isShown = (layout: Layout, panel: PanelId): boolean => {
  const g = groupOf(layout, panel);
  return !!g && g.active === panel && layout.docks[dockOf(layout, panel)].open && !away(layout, g);
};

/** Brings a panel into view where it lives. One of the hidden group ends the hiding. */
export const reveal = (layout: Layout, panel: PanelId): Layout => {
  const id = dockOf(layout, panel);
  return {
    ...withDock(layout, id, {
      root: eachGroup(layout.docks[id].root, (g) => (g.panels.includes(panel) ? { ...g, active: panel } : g)),
      open: true,
    }),
    hidden: layout.hidden && !layout.hideGroup.includes(panel),
  };
};

/** A press on a panel's tab: it comes into view, or if it is in view its dock closes. */
export const press = (layout: Layout, panel: PanelId): Layout =>
  isShown(layout, panel) ? withDock(layout, dockOf(layout, panel), { open: false }) : reveal(layout, panel);

/** Moves a panel to a dock: among the tabs of the group `before` is in, ahead of it, or else of the dock's first group. */
export const place = (layout: Layout, panel: PanelId, to: DockId, before: PanelId | null = null): Layout => {
  if (before === panel) return layout;
  const next = lift(layout, panel),
    first = groupsOf(next.docks[to].root)[0];
  const root = !first
    ? group([panel])
    : eachGroup(next.docks[to].root, (g) => {
        if (before ? !g.panels.includes(before) : g !== first) return g;
        const panels = [...g.panels];
        panels.splice(before ? panels.indexOf(before) : panels.length, 0, panel);
        return group(panels, panel);
      });
  return reveal(withDock(next, to, { root }), panel);
};

/**
 * Drops a panel on the group `anchor` is in: in its middle it joins the tabs; on an edge the group is
 * split there, the panel taking that side. Dropped on its own group's edge it is split out of it.
 */
export const dropOn = (layout: Layout, panel: PanelId, anchor: PanelId, edge: Edge): Layout => {
  const home = groupOf(layout, anchor);
  if (!home) return layout;
  // On its own group there must be another panel to stay behind, and that one is the anchor.
  const stays = panel === anchor ? home.panels.find((p) => p !== panel) : anchor;
  if (!stays || (edge === 'centre' && home.panels.includes(panel))) return layout;
  const to = dockOf(layout, stays),
    next = lift(layout, panel);
  const root = eachGroup(next.docks[to].root, (g) => {
    if (!g.panels.includes(stays)) return g;
    if (edge === 'centre') return group([...g.panels, panel], panel);
    const fresh = group([panel]),
      firstly = edge === 'left' || edge === 'top';
    return {
      kind: 'split',
      dir: edge === 'left' || edge === 'right' ? 'row' : 'column',
      children: firstly ? [fresh, g] : [g, fresh],
      sizes: [0.5, 0.5],
    };
  });
  return reveal(withDock(next, to, { root: tidy(root) }), panel);
};

/** Slides the bar between two panes of a split: `share` is what the first takes of the two together. */
export const slide = (
  layout: Layout,
  dock: DockId,
  path: number[],
  first: number,
  second: number,
  share: number,
): Layout => {
  const at = (node: Node | null, rest: number[]): Node | null => {
    if (!node || node.kind !== 'split') return node;
    if (rest.length > 0)
      return { ...node, children: node.children.map((c, n) => (n === rest[0] ? (at(c, rest.slice(1)) ?? c) : c)) };
    const both = (node.sizes[first] ?? 0) + (node.sizes[second] ?? 0),
      mine = both * Math.min(0.88, Math.max(0.12, share));
    return { ...node, sizes: node.sizes.map((s, n) => (n === first ? mine : n === second ? both - mine : s)) };
  };
  return withDock(layout, dock, { root: at(layout.docks[dock].root, path) });
};

export const setFloating = (layout: Layout, dock: DockId, floating: boolean): Layout =>
  withDock(layout, dock, { floating });
export const setSize = (layout: Layout, dock: DockId, size: number): Layout =>
  withDock(layout, dock, { size: clampSize(dock, size) });
export const setGrouped = (layout: Layout, panel: PanelId, grouped: boolean): Layout => ({
  ...layout,
  hideGroup: PANELS.filter((p) => (p === panel ? grouped : layout.hideGroup.includes(p))),
});
export const toggleHidden = (layout: Layout): Layout => ({ ...layout, hidden: !layout.hidden });

/** A kept layout made whole: every panel in exactly one group, whatever the save said. */
export const reviveLayout = (raw: unknown): Layout => {
  const fresh = defaultLayout(),
    saved = (raw && typeof raw === 'object' ? raw : {}) as {
      docks?: Record<string, unknown>;
      hideGroup?: unknown;
      hidden?: unknown;
    };
  if (!saved.docks || typeof saved.docks !== 'object') return fresh;
  const seen = new Set<PanelId>();
  const read = (value: unknown): Node | null => {
    const node = (value && typeof value === 'object' ? value : {}) as {
      children?: unknown;
      sizes?: unknown;
      dir?: unknown;
      panels?: unknown;
      active?: unknown;
    };
    if (Array.isArray(node.children)) {
      const children = (node.children as unknown[]).map(read),
        kept = children.filter((c): c is Node => !!c);
      const sizes =
        Array.isArray(node.sizes) &&
        node.sizes.length === children.length &&
        node.sizes.every((s) => typeof s === 'number' && s > 0)
          ? (node.sizes as number[]).filter((_, n) => !!children[n])
          : kept.map(() => 1);
      return tidy({ kind: 'split', dir: node.dir === 'column' ? 'column' : 'row', children: kept, sizes });
    }
    const panels = (Array.isArray(node.panels) ? node.panels : []).filter(
      (p): p is PanelId => isPanel(p) && !seen.has(p) && !!seen.add(p),
    );
    return panels.length > 0
      ? group(panels, isPanel(node.active) && panels.includes(node.active) ? node.active : panels[0]!)
      : null;
  };
  let layout: Layout = {
    docks: {} as Record<DockId, Dock>,
    hideGroup: Array.isArray(saved.hideGroup) ? saved.hideGroup.filter(isPanel) : fresh.hideGroup,
    hidden: saved.hidden === true,
  };
  for (const id of DOCKS) {
    const dock = (saved.docks[id] ?? {}) as Partial<Dock> & { panels?: unknown; active?: unknown };
    // A save from before docks could be split kept one list of tabs for each.
    const root = read(dock.root === undefined ? { panels: dock.panels, active: dock.active } : dock.root);
    layout.docks[id] = {
      root,
      open: dock.open === true && !!root,
      floating: dock.floating === true,
      size: clampSize(id, Number(dock.size) || fresh.docks[id].size),
    };
  }
  // A panel the save does not know (a newer one) goes where it would have been, without opening anything.
  for (const id of DOCKS)
    for (const panel of panelsIn(fresh.docks[id]))
      if (!seen.has(panel)) {
        const { open } = layout.docks[id],
          hidden = layout.hidden,
          active = groupsOf(layout.docks[id].root)[0]?.active;
        layout = place(layout, panel, id);
        if (active) layout = reveal(layout, active);
        layout = { ...withDock(layout, id, { open }), hidden };
      }
  return layout;
};

/**
 * The pinned side docks that must float after all, because the timeline would be left with less than
 * `least` of the `width` they share. The right one gives way first.
 */
export const squeezed = (layout: Layout, width: number, least = 560): DockId[] => {
  const pinned = (dock: DockId) => (drawn(layout, dock) && !layout.docks[dock].floating ? layout.docks[dock].size : 0);
  const out: DockId[] = [];
  let right = pinned('right');
  const left = pinned('left');
  if (right > 0 && width - left - right < least) {
    out.push('right');
    right = 0;
  }
  if (left > 0 && width - left - right < least) out.push('left');
  return out;
};
