import { useEffect } from 'react';
import { TokenDefs } from './components/Token';
import { Dock } from './grim/Dock';
import { Grim } from './grim/Grim';
import { NotesPanel } from './grim/NotesPanel';
import { ScriptPanel } from './grim/ScriptPanel';
import { TokensPanel } from './grim/TokensPanel';
import { Toolbar } from './grim/Toolbar';
import { useHotkeys } from './hotkeys/useHotkeys';
import { Panes } from './panes/Panes';
import { backgroundAssets } from './game/reduce';
import { pruneAssets } from './store/assets';
import { useGame, useGames } from './store/games';
import { useBackgroundUrl } from './store/hooks';
import { useCompact } from './store/screen';
import { useSettings } from './store/settings';

/** The grimoire is the page, with a panel at either side of it; a pane, when one is open, lies over it all. */
export const App = () => {
  useHotkeys();
  const theme = useSettings((state) => state.theme);
  // The stylesheet is light as it comes; the root says when it is to be dark.
  useEffect(() => {
    document.documentElement.dataset['theme'] = theme;
  }, [theme]);
  const compact = useCompact();
  const background = useBackgroundUrl(useGame().background);
  // A picture no game uses any more is dropped once, as the app starts: by then nothing can undo its way back to it.
  useEffect(() => {
    void pruneAssets(backgroundAssets(Object.values(useGames.getState().games))).catch(() => {});
  }, []);
  return (
    <>
      <TokenDefs />
      <Toolbar />
      <div
        className="stage"
        data-backed={background ? true : undefined}
        style={background ? { backgroundImage: `url(${JSON.stringify(background)})` } : undefined}
      >
        <Grim />
        <TokensPanel />
        <NotesPanel />
        <ScriptPanel />
      </div>
      {compact && <Dock />}
      <Panes />
    </>
  );
};
