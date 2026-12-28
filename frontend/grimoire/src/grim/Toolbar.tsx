import { useState, type ReactNode } from 'react';
import { Kbd } from '../components/Controls';
import { keptAtGate, labelOf, offered, type ActionId } from '../hotkeys/actions';
import { run } from '../hotkeys/run';
import { maySteps, restartReveal } from '../game/reveal';
import { apply, useGame, useGames } from '../store/games';
import { useHas, useKey, usePackState } from '../store/hooks';
import { captureTable, type Captured } from '../store/capture';
import { useCompact, useTouch } from '../store/screen';
import { useSettings } from '../store/settings';
import { useUi, type Pane } from '../store/ui';

const Action = ({
  action,
  children,
  on,
  disabled,
  icon,
}: {
  action: ActionId;
  children: ReactNode;
  on?: boolean;
  disabled?: boolean;
  /** Drawn in place of the words and the key, which go to the tooltip and the label instead. */
  icon?: ReactNode;
}) => {
  const key = useKey(action);
  // With the game's rulepack not here there is no table to act on: only what the gate keeps is offered.
  const gated = usePackState() !== 'ready' && !keptAtGate(action);
  if (gated) return null;
  if (icon) {
    const label = typeof children === 'string' ? children : undefined;
    return (
      <button
        className="tool tool-icon"
        data-action={action}
        data-on={on || undefined}
        disabled={disabled}
        onClick={() => run(action)}
        aria-label={label}
        title={key ? `${label} (${key})` : label}
      >
        {icon}
      </button>
    );
  }
  return (
    <button
      className="tool"
      data-action={action}
      data-on={on || undefined}
      disabled={disabled}
      onClick={() => run(action)}
    >
      <span>{children}</span>
      <Kbd>{key}</Kbd>
    </button>
  );
};

const UndoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
  </svg>
);

const RedoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
  </svg>
);

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    <path d="M4 4l16 16" />
  </svg>
);

const GearIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

const PinIcon = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 3h6l-1 6 3.5 3.5v1.5h-11v-1.5L10 9 9 3zM12 14v7" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 8h3.5l1.5-2.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
    <circle cx="12" cy="13.2" r="3.4" />
  </svg>
);

const TickIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const CAMERA_SAYS: Record<Captured | 'idle' | 'busy', string> = {
  idle: 'Copy a picture of the table',
  busy: 'Drawing the table…',
  copied: 'Copied to the clipboard',
  saved: 'Saved as a file',
  failed: 'The picture could not be made',
};

const FlagIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 21V4M5 4h13l-3 4.5 3 4.5H5" />
  </svg>
);

const isOpen = (pane: Pane | null, kind: Pane['kind'] | null) => pane?.kind === kind;

/** The bar along the top: the game, the five modes, and the rest. Every button is a hotkey's action. */
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

/** What the menu of a small screen holds: the panes the wide toolbar names one by one. */
const MENU = [
  { action: 'pane.seats', label: 'Seats', kind: 'seats' },
  { action: 'pane.script', label: 'Script', kind: 'script' },
  { action: 'pane.npcs', label: null, kind: 'npcs' },
  { action: 'pane.selection', label: 'Characters', kind: 'selection' },
  { action: 'pane.reveal', label: 'Reveal', kind: null },
  { action: 'pane.state', label: 'Gamestate', kind: 'state' },
  { action: 'grim.clear', label: 'Clear the grimoire', kind: 'clear' },
  { action: 'pane.settings', label: 'Settings', kind: 'settings' },
] as const;

export const Toolbar = () => {
  const game = useGame();
  const has = useHas();
  const pane = useUi((state) => state.pane);
  const panels = useSettings((state) => state.panels);
  const reveal = game.reveal?.on === true;
  // In the reveal, undo and redo step through the reveal alone.
  const canUndo = useGames((state) => maySteps(game, state.history[state.currentId]?.past.at(-1)));
  const canRedo = useGames((state) => maySteps(game, state.history[state.currentId]?.future[0]));

  const hideBar = useSettings((state) => state.hideBar);
  const setSetting = useSettings((state) => state.set);
  // Pinned, the bar stays; unpinned, it goes out of sight until the pointer is at the top of the page.
  const pin = (
    <button
      className="tool tool-icon"
      aria-pressed={!hideBar}
      aria-label={hideBar ? 'Keep the toolbar in sight' : 'Hide the toolbar when not in use'}
      title={hideBar ? 'Keep the toolbar in sight' : 'Hide the toolbar when not in use'}
      data-on={!hideBar || undefined}
      onClick={() => setSetting({ hideBar: !hideBar })}
    >
      <PinIcon off={hideBar} />
    </button>
  );
  const compact = useCompact();
  // A finger cannot hover at the top edge to bring a hidden bar back, so a touch screen is offered no way to hide it.
  const pinned = useTouch() || compact;
  const ready = usePackState() === 'ready';
  // The table as a picture, on the clipboard; the button says for a moment how it went.
  const [shot, setShot] = useState<Captured | 'idle' | 'busy'>('idle');
  const camera = ready && (
    <button
      className="tool tool-icon"
      data-action="capture"
      data-state={shot}
      disabled={shot === 'busy'}
      aria-label={CAMERA_SAYS[shot]}
      title={CAMERA_SAYS[shot]}
      onClick={() => {
        setShot('busy');
        void captureTable().then((went) => {
          setShot(went);
          setTimeout(() => setShot('idle'), 1800);
        });
      }}
    >
      {shot === 'copied' || shot === 'saved' ? <TickIcon /> : <CameraIcon />}
    </button>
  );
  const [menu, setMenu] = useState(false);

  const eye = (
    <Action action="grim.toggle" on={!game.grimShown} icon={game.grimShown ? <EyeIcon /> : <EyeOffIcon />}>
      {game.grimShown ? 'Hide the grimoire' : 'Show the grimoire'}
    </Action>
  );
  const result = (
    <Action action="reveal.result" on={isOpen(pane, 'result')} icon={compact ? <FlagIcon /> : undefined}>
      {compact ? 'Game result' : 'Result'}
    </Action>
  );
  const undo = (
    <Action action="edit.undo" disabled={!canUndo} icon={<UndoIcon />}>
      Undo
    </Action>
  );
  const redo = (
    <Action action="edit.redo" disabled={!canRedo} icon={<RedoIcon />}>
      Redo
    </Action>
  );

  // A small screen has one row: the game, what is pressed all evening, and a menu for the rest.
  if (compact)
    return (
      <nav className="toolbar" data-compact>
        {camera}
        <button className="tool" data-on={isOpen(pane, 'games') || undefined} onClick={() => run('pane.games')}>
          Library
        </button>
        <span className="game-title" title="The game on the table">
          {game.name}
        </span>
        <div className="tools">
          {reveal ? result : eye}
          {undo}
          {redo}
          <button
            className="tool tool-icon"
            aria-label="Menu"
            aria-haspopup="menu"
            aria-expanded={menu}
            data-on={menu || undefined}
            onClick={() => setMenu(!menu)}
          >
            <MenuIcon />
          </button>
        </div>
        {menu && (
          <>
            <div className="menu-scrim" onPointerDown={() => setMenu(false)} />
            <div className="menu" role="menu">
              {MENU.filter((item) => offered(item.action, has) && (ready || keptAtGate(item.action))).map((item) => (
                <button
                  key={item.action}
                  role="menuitem"
                  data-on={(item.kind === null ? reveal : isOpen(pane, item.kind)) || undefined}
                  onClick={() => {
                    setMenu(false);
                    run(item.action);
                  }}
                >
                  {item.label ?? labelOf(item.action, has)}
                </button>
              ))}
              {reveal && (
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    apply(restartReveal);
                  }}
                >
                  Start the reveal over
                </button>
              )}
            </div>
          </>
        )}
      </nav>
    );

  return (
    <nav className="toolbar">
      <div className="tools">
        {!pinned && pin}
        {camera}
        <Action action="pane.games" on={isOpen(pane, 'games')}>
          Library
        </Action>
        {/* Which game is on the table is said beside the way to the rest of them. */}
        <span className="game-title" title="The game on the table">
          {game.name}
        </span>
      </div>
      <div className="tools modes">
        <Action action="pane.seats" on={isOpen(pane, 'seats')}>
          Seats
        </Action>
        <Action action="pane.script" on={isOpen(pane, 'script')}>
          Script
        </Action>
        {offered('pane.npcs', has) && (
          <Action action="pane.npcs" on={isOpen(pane, 'npcs')}>
            {labelOf('pane.npcs', has)}
          </Action>
        )}
        <Action action="pane.selection" on={isOpen(pane, 'selection')}>
          Characters
        </Action>
        <Action action="pane.grimoire" on={pane === null && !reveal}>
          Grimoire
        </Action>
        <Action action="pane.reveal" on={reveal}>
          Reveal
        </Action>
      </div>
      {reveal ? (
        <div className="tools">
          {result}
          <button className="tool" onClick={() => apply(restartReveal)} title="Every token face down again">
            <span>Start over</span>
          </button>
          {undo}
          {redo}
          <Action action="pane.settings" on={isOpen(pane, 'settings')} icon={<GearIcon />}>
            Settings
          </Action>
        </div>
      ) : (
        <div className="tools">
          {/* The trays' panels have no button here: each has its tab at the edge and its key. */}
          <Action action="panel.notes" on={panels.notes.open}>
            Notes
          </Action>
          <Action action="sheet.characters" on={panels.right.open}>
            Sheet
          </Action>
          <Action action="pane.state" on={isOpen(pane, 'state')}>
            State
          </Action>
          {eye}
          {undo}
          {redo}
          <Action action="pane.settings" on={isOpen(pane, 'settings')} icon={<GearIcon />}>
            Settings
          </Action>
        </div>
      )}
    </nav>
  );
};
