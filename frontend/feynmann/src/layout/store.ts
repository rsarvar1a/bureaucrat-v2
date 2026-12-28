// The layout in use, kept in localStorage, and the passing state of the shell: what is being dragged,
// whether the command palette or the layout's settings are open.

import { create } from 'zustand';
import type { Selection } from '../store';
import {
  defaultLayout,
  dropOn,
  place,
  press,
  reveal,
  reviveLayout,
  setFloating,
  setGrouped,
  setSize,
  slide,
  toggleHidden,
  type DockId,
  type Edge,
  type Layout,
  type PanelId,
} from './model';

const KEY = 'feynmann.layout';
const kept = (): Layout => {
  try {
    return reviveLayout(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaultLayout();
  }
};

export type Pane = 'scenario' | 'settings' | 'import';

type LayoutStore = {
  layout: Layout;
  dragging: PanelId | null;
  /** Open when not null; `scope` narrows it to what one player, ability or field can do. */
  palette: { scope: Selection } | null;
  /** The pane open over the page, if one is. */
  pane: Pane | null;
  press: (panel: PanelId) => void;
  reveal: (panel: PanelId) => void;
  place: (panel: PanelId, dock: DockId, before?: PanelId | null) => void;
  dropOn: (panel: PanelId, anchor: PanelId, edge: Edge) => void;
  slide: (dock: DockId, path: number[], first: number, second: number, share: number) => void;
  setFloating: (dock: DockId, floating: boolean) => void;
  setSize: (dock: DockId, size: number) => void;
  setGrouped: (panel: PanelId, grouped: boolean) => void;
  toggleHidden: () => void;
  reset: () => void;
  setDragging: (panel: PanelId | null) => void;
  openPalette: (scope?: Selection) => void;
  closePalette: () => void;
  /** Settings is waiting for a key to bind: no key does anything else. */
  capturing: boolean;
  setPane: (pane: Pane | null) => void;
  setCapturing: (capturing: boolean) => void;
};

export const useLayout = create<LayoutStore>((set) => {
  const change = (how: (layout: Layout) => Layout) => set((s) => ({ layout: how(s.layout) }));
  return {
    layout: kept(),
    dragging: null,
    palette: null,
    pane: null,
    press: (panel) => change((l) => press(l, panel)),
    reveal: (panel) => change((l) => reveal(l, panel)),
    place: (panel, dock, before = null) => change((l) => place(l, panel, dock, before)),
    dropOn: (panel, anchor, edge) => change((l) => dropOn(l, panel, anchor, edge)),
    slide: (dock, path, first, second, share) => change((l) => slide(l, dock, path, first, second, share)),
    setFloating: (dock, floating) => change((l) => setFloating(l, dock, floating)),
    setSize: (dock, size) => change((l) => setSize(l, dock, size)),
    setGrouped: (panel, grouped) => change((l) => setGrouped(l, panel, grouped)),
    toggleHidden: () => change(toggleHidden),
    reset: () => set({ layout: defaultLayout() }),
    setDragging: (dragging) => set({ dragging }),
    openPalette: (scope = null) => set({ palette: { scope } }),
    closePalette: () => set({ palette: null }),
    capturing: false,
    setPane: (pane) => set({ pane }),
    setCapturing: (capturing) => set({ capturing }),
  };
});

useLayout.subscribe((s, before) => {
  if (s.layout === before.layout) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(s.layout));
  } catch {
    /* storage shut: the layout holds for the session */
  }
});
