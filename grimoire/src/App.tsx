import { useEffect } from 'react';
import { TokenDefs } from './components/Token';
import { Dock } from './grim/Dock';
import { Grim } from './grim/Grim';
import { NotesPanel } from './grim/NotesPanel';
import { ScriptPanel } from './grim/ScriptPanel';
import { TokensPanel } from './grim/TokensPanel';
import { Toolbar } from './grim/Toolbar';
import { useHotkeys } from './hotkeys/useHotkeys';
import { PackGate } from './panes/PackGate';
import { Panes } from './panes/Panes';
import { backgroundAssets } from './game/reduce';
import { fontHref, themeVars } from './game/theme';
import { pruneAssets } from './store/assets';
import { useGame, useGames } from './store/games';
import { useBackgroundUrl, usePackState } from './store/hooks';
import { usePacks } from './store/packs';
import { useCompact, useMoreContrast, useTouch } from './store/screen';
import { useSettings } from './store/settings';

/** The grimoire is the page, with a panel at either side of it; a pane, when one is open, lies over it all. */
export const App = () => {
  useHotkeys();
  const theme = useSettings((state) => state.theme);
  const custom = useSettings((state) => state.custom);
  // The stylesheet is light as it comes; the root says when it is to be dark, and a theme of the
  // user's own is its base with its colours laid over as custom properties.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset['theme'] = theme === 'custom' ? custom.base : theme;
    const vars = theme === 'custom' ? themeVars(custom) : {};
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name);
    };
  }, [theme, custom]);
  // A stylesheet of the user's own comes last on the page, so it has the last word.
  const sheet = theme === 'custom' ? custom.css : '';
  useEffect(() => {
    if (!sheet.trim()) return;
    const style = document.createElement('style');
    style.dataset['theme'] = 'custom';
    style.textContent = sheet;
    document.head.append(style);
    return () => style.remove();
  }, [sheet]);
  // A font of the user's is a stylesheet from Google Fonts, asked for only while their theme is on.
  const display = theme === 'custom' ? custom.fonts.display : undefined;
  const body = theme === 'custom' ? custom.fonts.body : undefined;
  useEffect(() => {
    const links = [...new Set([display, body])]
      .filter((name) => name !== undefined)
      .map((name) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = fontHref(name);
        // A family with no bold is refused when asked for one: ask again for what it has.
        link.onerror = () => {
          link.onerror = null;
          link.href = fontHref(name, true);
        };
        document.head.append(link);
        return link;
      });
    return () => links.forEach((link) => link.remove());
  }, [display, body]);
  // Hidden, the toolbar leaves the page to the table and comes back under a pointer at the top edge.
  // Stilled in Settings, the page says so on its root, where the stylesheet and `motionReduced` read it.
  const reduceMotion = useSettings((state) => state.reduceMotion);
  const moreContrast = useMoreContrast();
  useEffect(() => {
    const root = document.documentElement;
    if (!reduceMotion) return;
    root.dataset['still'] = '';
    return () => {
      delete root.dataset['still'];
    };
  }, [reduceMotion]);
  // So with the other two things Settings does for those who see the page differently: shapes for
  // types and sides, and more contrast, which the system may ask for as well.
  const shapes = useSettings((state) => state.shapes);
  const contrast = useSettings((state) => state.highContrast) || moreContrast;
  useEffect(() => {
    const root = document.documentElement;
    if (shapes) root.dataset['shapes'] = '';
    if (contrast) root.dataset['contrast'] = '';
    return () => {
      delete root.dataset['shapes'];
      delete root.dataset['contrast'];
    };
  }, [shapes, contrast]);
  // Not on a touch screen or a small one, where nothing can hover there to bring it back.
  const compact = useCompact();
  const touch = useTouch();
  const hideBar = useSettings((state) => state.hideBar) && !compact && !touch;
  useEffect(() => {
    const root = document.documentElement;
    if (!hideBar) return;
    root.dataset['hidebar'] = '';
    return () => {
      delete root.dataset['hidebar'];
    };
  }, [hideBar]);
  const game = useGame();
  // The table's own state, said on the root for a stylesheet of the user's own: which game and
  // script it is, which night, how many sit, and whether the grimoire is open. None of it is secret.
  const script = game.script.kind === 'edition' ? game.script.edition : 'custom';
  const revealing = game.reveal?.on === true;
  useEffect(() => {
    const root = document.documentElement;
    const said: Record<string, string | undefined> = {
      pack: game.pack || undefined,
      script,
      night: game.night,
      players: String(game.seats.length),
      grim: revealing ? 'reveal' : game.grimShown ? 'shown' : 'hidden',
    };
    for (const [name, value] of Object.entries(said)) {
      if (value === undefined) delete root.dataset[name];
      else root.dataset[name] = value;
    }
  }, [game.pack, script, game.night, game.seats.length, game.grimShown, revealing]);
  // The game on the table is of a rulepack, which is read from this browser's store when the game is.
  useEffect(() => {
    void usePacks.getState().ensure(game.pack);
  }, [game.pack]);
  const ready = usePackState() === 'ready';
  const reveal = game.reveal?.on === true;
  const background = useBackgroundUrl(game.background);
  // A game's picture lies under the whole page, toolbar and all, so it is the page's and not the stage's.
  useEffect(() => {
    const root = document.documentElement;
    if (!background) return;
    root.dataset['backed'] = '';
    root.style.setProperty('--image', `url(${JSON.stringify(background)})`);
    return () => {
      delete root.dataset['backed'];
      root.style.removeProperty('--image');
    };
  }, [background]);
  // A picture no game uses any more is dropped once, as the app starts: by then nothing can undo its way back to it.
  useEffect(() => {
    void pruneAssets(backgroundAssets(Object.values(useGames.getState().games))).catch(() => {});
  }, []);
  return (
    <>
      <TokenDefs />
      <Toolbar />
      <div className="stage">
        {/* Without its rulepack a game cannot be drawn: the page says so instead. */}
        {ready ? <Grim /> : <PackGate />}
        {/* The reveal is the ring and nothing beside it. */}
        {ready && !reveal && (
          <>
            <TokensPanel />
            <NotesPanel />
            <ScriptPanel />
          </>
        )}
      </div>
      {compact && ready && !reveal && <Dock />}
      <Panes />
    </>
  );
};
