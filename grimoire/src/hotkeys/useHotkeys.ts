import { useEffect } from 'react';
import { revealing } from '../game/reveal';
import { currentGame } from '../store/games';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';
import { ACTIONS, usable } from './actions';
import { actionFor, bindingOf, effective } from './bindings';
import { run } from './run';

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * The one key listener. A key typed into a field is that field's, except the key that closes
 * the pane; and nothing fires while the settings pane is waiting for a key to bind. In the reveal
 * only its own keys and the modes are live.
 */
export const useHotkeys = (): void => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing || useUi.getState().capturing) return;
      const pressed = bindingOf(event);
      if (!pressed) return;
      const reveal = revealing(currentGame());
      const action = actionFor(effective(ACTIONS, useSettings.getState().bindings), pressed, (id) =>
        usable(id, reveal),
      );
      if (!action) return;
      if (typing(event.target) && action !== 'pane.close') return;
      event.preventDefault();
      run(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
};
