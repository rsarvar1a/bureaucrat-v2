import { useEffect } from 'react';
import { TokenDefs } from './components/Token';
import { Grim } from './grim/Grim';
import { ScriptPanel } from './grim/ScriptPanel';
import { TokensPanel } from './grim/TokensPanel';
import { Toolbar } from './grim/Toolbar';
import { useHotkeys } from './hotkeys/useHotkeys';
import { Panes } from './panes/Panes';
import { useSettings } from './store/settings';

/** The grimoire is the page, with a panel at either side of it; a pane, when one is open, lies over it all. */
export const App = () => {
  useHotkeys();
  const theme = useSettings((state) => state.theme);
  // The stylesheet is light as it comes; the root says when it is to be dark.
  useEffect(() => {
    document.documentElement.dataset['theme'] = theme;
  }, [theme]);
  return (
    <>
      <TokenDefs />
      <Toolbar />
      <div className="stage">
        <Grim />
        <TokensPanel />
        <ScriptPanel />
      </div>
      <Panes />
    </>
  );
};
