import { create } from 'zustand';

/** The one pane that may be open over the grimoire, and what it is about. */
export type Pane =
  | { kind: 'seats' }
  | { kind: 'addSeat' }
  | { kind: 'script' }
  | { kind: 'npcs' }
  | { kind: 'selection' }
  | { kind: 'games' }
  | { kind: 'settings' }
  // Asks before the grimoire is cleared.
  | { kind: 'clear' }
  // The game as text, to copy out or to lay another over it.
  | { kind: 'state' }
  // In the reveal: who is written in the middle as having won.
  | { kind: 'result' }
  | { kind: 'seat'; seatId: string }
  | { kind: 'token'; seatId: string }
  | { kind: 'bluff'; index: number }
  // The reminder menu for a seat; with `reminderId`, the text of that custom reminder instead.
  | { kind: 'reminder'; seatId: string; reminderId?: string };

type UiState = {
  pane: Pane | null;
  /** True while the settings pane is waiting for a key to bind, so no hotkey fires. */
  capturing: boolean;
  open: (pane: Pane) => void;
  /** Opens a pane, or closes it if it is the one already open: what a hotkey pressed twice does. */
  toggle: (pane: Pane) => void;
  close: () => void;
  setCapturing: (capturing: boolean) => void;
};

export const useUi = create<UiState>()((set, get) => ({
  pane: null,
  capturing: false,
  open: (pane) => set({ pane }),
  toggle: (pane) => set({ pane: get().pane?.kind === pane.kind ? null : pane }),
  close: () => set({ pane: null }),
  setCapturing: (capturing) => set({ capturing }),
}));
