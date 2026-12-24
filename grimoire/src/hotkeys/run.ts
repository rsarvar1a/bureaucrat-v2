import { bagSize, deal, playerSeats, randomBag, setGrimShown, setNight, MAX_SEATS } from '../game/reduce';
import { lookupFor, scriptOf } from '../game/script';
import { apply, currentGame, useGames } from '../store/games';
import { useSettings, type ScriptTab } from '../store/settings';
import { useUi } from '../store/ui';
import type { ActionId } from './actions';

/** Draws a random bag for the table. False when the table or the script cannot make one. */
export const shuffleBag = (): boolean => {
  const game = currentGame();
  const script = scriptOf(game.script);
  const next = randomBag(game, script, lookupFor(script));
  if (!next) return false;
  apply(() => next);
  return true;
};

/** Whether the bag holds exactly one token for every player seat. */
export const canAssign = (): boolean => {
  const game = currentGame();
  const seats = playerSeats(game, lookupFor(scriptOf(game.script))).length;
  return seats > 0 && bagSize(game) === seats;
};

export const assignBag = (): boolean => {
  if (!canAssign()) return false;
  apply((game) => deal(game, lookupFor(scriptOf(game.script))));
  return true;
};

const ui = () => useUi.getState();
const settings = () => useSettings.getState();

/** Brings the script panel up on a tab, or folds it away if it is already there. */
const showScript = (tab: ScriptTab) => {
  const { panels, scriptTab, setPanel, set } = settings();
  const there = panels.right.open && scriptTab === tab;
  setPanel('right', { open: !there });
  if (!there) set({ scriptTab: tab });
};

/** What each action does. A pane's own actions do nothing while another pane, or none, is open. */
const RUN: Record<ActionId, () => void> = {
  'pane.seats': () => ui().toggle({ kind: 'seats' }),
  'pane.script': () => ui().toggle({ kind: 'script' }),
  'pane.npcs': () => ui().toggle({ kind: 'npcs' }),
  'pane.selection': () => ui().toggle({ kind: 'selection' }),
  'pane.grimoire': () => ui().close(),
  'pane.night': () => showScript('night'),
  'pane.reference': () => showScript('characters'),
  'panel.left': () => settings().setPanel('left', { open: !settings().panels.left.open }),
  'pane.bluffs': () => {
    const empty = currentGame().bluffs.findIndex((bluff) => bluff === null);
    ui().toggle({ kind: 'bluff', index: empty < 0 ? 0 : empty });
  },
  'pane.games': () => ui().toggle({ kind: 'games' }),
  'pane.settings': () => ui().toggle({ kind: 'settings' }),
  'pane.close': () => ui().close(),
  'grim.toggle': () => apply((game) => setGrimShown(game, !game.grimShown)),
  'night.switch': () => apply((game) => setNight(game, game.night === 'first' ? 'other' : 'first'), false),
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
  'edit.undo': () => useGames.getState().undo(),
  'edit.redo': () => useGames.getState().redo(),
};

export const run = (action: ActionId): void => RUN[action]();
