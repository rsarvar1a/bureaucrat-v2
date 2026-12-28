import { useEffect, useMemo, useState } from 'react';
import type { ParsedScript } from '../pack/script';
import { BLANK, NO_PACK } from '../pack/blank';
import type { Rulepack } from '../pack/types';
import { lookupFor, scriptOf, type Lookup } from '../game/script';
import type { Background, Game } from '../game/types';
import { ACTIONS, type ActionId, type Has } from '../hotkeys/actions';
import { hasOf } from '../hotkeys/has';
import { effective, formatBinding, type Binding } from '../hotkeys/bindings';
import { assetUrl } from './assets';
import { currentGame, useGame } from './games';
import { packOf, usePacks } from './packs';
import { useSettings } from './settings';

/** The rulepack the game on the table is of; a blank one until it has been read (see `usePackState`). */
export const usePack = (): Rulepack => {
  const id = useGame().pack;
  return usePacks((state) => state.loaded[id]) ?? BLANK;
};

/** The same, from outside a component. */
export const currentPack = (): Rulepack => packOf(currentGame().pack);

/** Whether the table's rulepack is at hand, still being read, or not in this browser at all. */
export const usePackState = (): 'ready' | 'reading' | 'missing' => {
  const id = useGame().pack;
  return usePacks((state) =>
    state.loaded[id] ? 'ready' : id === NO_PACK || state.missing[id] ? 'missing' : 'reading',
  );
};

/** The game on the table with its rulepack, its script parsed and a lookup over it. */
export const useTable = (): { game: Game; pack: Rulepack; script: ParsedScript; lookup: Lookup } => {
  const game = useGame();
  const pack = usePack();
  const script = useMemo(() => scriptOf(pack, game.script), [pack, game.script]);
  const lookup = useMemo(() => lookupFor(pack, script), [pack, script]);
  return { game, pack, script, lookup };
};

/** The same, from outside a component. */
export const currentTable = (): { game: Game; pack: Rulepack; script: ParsedScript; lookup: Lookup } => {
  const game = currentGame();
  const pack = currentPack();
  const script = scriptOf(pack, game.script);
  return { game, pack, script, lookup: lookupFor(pack, script) };
};

/** Whether the table's rulepack is at hand, from outside a component. */
export const packReady = (): boolean => !!usePacks.getState().loaded[currentGame().pack];

/** What the rulepack in use gives the page to offer: which actions there are, and what its trays are called. */
export const useHas = (): Has => {
  const { pack, script } = useTable();
  return useMemo(() => hasOf(pack, script), [pack, script]);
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

/** Where the page can draw a game's background from, once it is known; null for none. */
export const useBackgroundUrl = (background: Background | null): string | null => {
  const [kept, setKept] = useState<{ id: string; url: string | null } | null>(null);
  const id = background?.kind === 'asset' ? background.id : null;
  useEffect(() => {
    if (id === null) return;
    let live = true;
    void assetUrl(id).then((url) => live && setKept({ id, url }));
    return () => {
      live = false;
    };
  }, [id]);
  if (background?.kind === 'url') return background.url;
  return id !== null && kept?.id === id ? kept.url : null;
};
