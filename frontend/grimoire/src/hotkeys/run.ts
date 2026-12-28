import { bagSize, bluffsOf, deal, playerSeats, randomBag, setGrimShown, setNight, MAX_SEATS } from '../game/reduce';
import { enterReveal, leaveReveal, maySteps, revealing } from '../game/reveal';
import { apply, currentGame, useGames } from '../store/games';
import { currentPack, currentTable, packReady } from '../store/hooks';
import type { Night } from '../game/types';
import { useLibrary } from '../store/library';
import { useSettings } from '../store/settings';
import { useUi, type Pane } from '../store/ui';
import { keptAtGate, offered, type ActionId } from './actions';
import { hasOf } from './has';

/** Draws a random bag for the table. False when the table or the script cannot make one. */
export const shuffleBag = (): boolean => {
  const { game, pack, script, lookup } = currentTable();
  const next = randomBag(game, pack, script, lookup);
  if (!next) return false;
  apply(() => next);
  return true;
};

/** Whether the bag holds exactly one token for every player seat. */
export const canAssign = (): boolean => {
  const { game, pack, lookup } = currentTable();
  const seats = playerSeats(game, pack, lookup).length;
  return seats > 0 && bagSize(game) === seats;
};

export const assignBag = (): boolean => {
  if (!canAssign()) return false;
  const { pack, lookup } = currentTable();
  apply((game) => deal(game, pack, lookup));
  return true;
};

const ui = () => useUi.getState();
const settings = () => useSettings.getState();

/**
 * Brings the sheet up on a tab, or folds it away if it is already there. A night's tab is also
 * the night the tokens are numbered for, so choosing one sets the game's.
 */
const showSheet = (tab: 'characters' | Night) => {
  const { panels, scriptTab, setPanel, set } = settings();
  const shown = scriptTab === 'characters' ? 'characters' : currentGame().night;
  const there = panels.right.open && shown === tab;
  setPanel('right', { open: !there });
  if (there) return;
  set({ scriptTab: tab === 'characters' ? 'characters' : 'night' });
  if (tab !== 'characters') apply((game) => setNight(game, tab), false);
};

/** One of the numbered modes: out of the reveal, which is kept as it stands, and onto a pane or none. */
const mode = (pane: Pane | null) => {
  apply(leaveReveal, false);
  if (pane) ui().toggle(pane);
  else ui().close();
};

/** Undo or redo, which in the reveal stops at the reveal's own beginning. */
const step = (way: 'undo' | 'redo') => {
  const { history, currentId } = useGames.getState();
  const own = history[currentId];
  const other = way === 'undo' ? own?.past.at(-1) : own?.future[0];
  if (maySteps(currentGame(), other)) useGames.getState()[way]();
};

/** What each action does. A pane's own actions do nothing while another pane, or none, is open. */
const RUN: Record<ActionId, () => void> = {
  'pane.seats': () => mode({ kind: 'seats' }),
  'pane.script': () => mode({ kind: 'script' }),
  'pane.npcs': () => mode({ kind: 'npcs' }),
  'pane.selection': () => mode({ kind: 'selection' }),
  'pane.grimoire': () => mode(null),
  'pane.reveal': () => {
    ui().close();
    apply(revealing(currentGame()) ? leaveReveal : enterReveal, false);
  },
  'sheet.characters': () => showSheet('characters'),
  'sheet.first': () => showSheet('first'),
  'sheet.other': () => showSheet('other'),
  'panel.extras': () => settings().setPanel('extras', { open: !settings().panels.extras.open }),
  'panel.left': () => settings().setPanel('bluffs', { open: !settings().panels.bluffs.open }),
  'panel.notes': () => settings().setPanel('notes', { open: !settings().panels.notes.open }),
  'pane.bluffs': () => {
    const count = currentPack().trays?.bluffs?.count ?? 0;
    const empty = bluffsOf(currentGame(), count).findIndex((bluff) => bluff === null);
    ui().toggle({ kind: 'bluff', index: empty < 0 ? 0 : empty });
  },
  // The key opens the library where the games are; a link elsewhere opens it on another tab.
  'pane.games': () => {
    useLibrary.getState().setTab('games');
    ui().toggle({ kind: 'games' });
  },
  'pane.state': () => ui().toggle({ kind: 'state' }),
  'pane.settings': () => ui().toggle({ kind: 'settings' }),
  'pane.close': () => ui().close(),
  'grim.toggle': () => apply((game) => setGrimShown(game, !game.grimShown)),
  'grim.clear': () => ui().toggle({ kind: 'clear' }),
  'night.badges': () => settings().set({ nightBadges: !settings().nightBadges }),
  'seat.add': () => {
    if (currentGame().seats.length < MAX_SEATS) ui().toggle({ kind: 'addSeat' });
  },
  'selection.shuffle': () => {
    if (ui().pane?.kind === 'selection') shuffleBag();
  },
  'selection.assign': () => {
    if (ui().pane?.kind === 'selection' && assignBag()) ui().close();
  },
  'edit.undo': () => step('undo'),
  'edit.redo': () => step('redo'),
  'reveal.result': () => {
    if (revealing(currentGame())) ui().toggle({ kind: 'result' });
  },
};

/**
 * Does what an action does. Nothing, while the game's rulepack is not at hand (but for the few
 * that help with that), or when the rulepack has nothing the action is about.
 */
export const run = (action: ActionId): void => {
  if (!packReady()) {
    if (keptAtGate(action)) RUN[action]();
    return;
  }
  const { pack, script } = currentTable();
  if (offered(action, hasOf(pack, script))) RUN[action]();
};
