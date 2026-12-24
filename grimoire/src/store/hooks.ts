import { useMemo } from 'react';
import type { ParsedScript } from '@clocktower/parse';
import { lookupFor, scriptOf, type Lookup } from '../game/script';
import type { Game } from '../game/types';
import { ACTIONS, type ActionId } from '../hotkeys/actions';
import { effective, formatBinding, type Binding } from '../hotkeys/bindings';
import { useGame } from './games';
import { useSettings } from './settings';

/** The game on the table with its script parsed and a lookup over it. */
export const useTable = (): { game: Game; script: ParsedScript; lookup: Lookup } => {
  const game = useGame();
  const script = useMemo(() => scriptOf(game.script), [game.script]);
  const lookup = useMemo(() => lookupFor(script), [script]);
  return { game, script, lookup };
};

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Every action's binding in force. */
export const useBindings = (): Record<ActionId, Binding | null> => {
  const overrides = useSettings((state) => state.bindings);
  return useMemo(() => effective(ACTIONS, overrides), [overrides]);
};

/** The key an action is on, written out, or an empty string when it has none. */
export const useKey = (action: ActionId): string => {
  const binding = useBindings()[action];
  return binding ? formatBinding(binding, isMac) : '';
};
