import { TokenDefs } from './components/Token';
import { Grim } from './grim/Grim';
import { Toolbar } from './grim/Toolbar';
import { useHotkeys } from './hotkeys/useHotkeys';
import { Panes } from './panes/Panes';

/** The grimoire is the page; a pane, when one is open, lies over it. */
export const App = () => {
  useHotkeys();
  return (
    <>
      <TokenDefs />
      <Toolbar />
      <Grim />
      <Panes />
    </>
  );
};
