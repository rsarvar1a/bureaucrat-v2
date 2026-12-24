# Grimoire

A digital grimoire for a Storyteller running a game in the room: seats in a ring, tokens,
reminders, the night order. It is a static site, served at `bureaucrat.app`. There is no server
behind it and nothing leaves the browser: every game is kept in `localStorage`, several side by
side, and moves between browsers only as an exported file.

React, Vite and Zustand; plain CSS. The rules of the game it leans on (script parsing, the
official character data, night order, jinxes, setup counts) are `../clocktower/`, shared with the
bot, and the grimoire imports nothing else from outside its own folder (ESLint enforces it).

```sh
bun run grimoire:dev      # from the repository root: icons, then the dev server
bun run grimoire:build    # icons, then grimoire/dist
bun test grimoire         # the pure modules
```

## Structure

```
scripts/sync-icons.ts   # downloads the official icons named in clocktower/data/icons.json
public/icons/           # where they land (gitignored); public/_headers is Cloudflare's cache policy
src/
  game/                 # pure: no React, no DOM, all of it tested
    types.ts            #   Game, Seat, Reminder, ScriptChoice
    reduce.ts           #   every change to a game, as Game → Game
    script.ts           #   the script a game plays, lookups, which icon a token shows
    layout.ts           #   the ring, and what dropping a dragged seat does
    library.ts          #   folders of games: move, copy, search, export and import
    night.ts            #   who wakes and in what order
    reveal.ts           #   the reveal: a table of its own over the game's seats
    reminders.ts load.ts
  store/                # zustand: games (persisted, with undo), settings (persisted), ui (the open pane)
  hotkeys/              # actions.ts is the registry, bindings.ts the pure matching, run.ts what each does
  components/           # Token, ReminderToken, Icon, Modal, TokenBox, Controls
  grim/                 # the page: Grim (ring, seat and reminder drag, town square), Toolbar,
                        #   and the two side panels (TokensPanel, ScriptPanel) on FloatingPanel
  panes/                # one file per pane; Panes.tsx picks the open one
  styles/app.css
tests/                  # bun test, pure modules only
```

## How it fits together

- **The grimoire is the page.** Everything else is a pane over it (`store/ui.ts` holds at most
  one), translucent so the table stays in sight.
- **Two panels flank the ring.** Bluffs and the Fabled on the left, the script (characters,
  first night, other nights) on the right. The ring never moves for them: it stays in the middle and they lie beside it. Dragged by the
  header they float, dragged by an edge they resize (double-click to reset), and each folds to a tab
  at its edge and comes back as it was. Where they are is a setting, not part
  of a game.
- **Reminders live on the ring.** Each seat's stack runs from its token towards the middle. The
  next free place is a hover zone where a + slides in and opens the reminder menu; a placed
  reminder shows a trash (and, if custom, a pencil) on hover, and drags to any place in any stack.
- **Paper by default.** The stylesheet's `:root` is the light theme (a parchment ground with a
  faint grain); `data-theme="dark"` on the root, set from Settings, swaps the variables. A colour
  that differs between the two is a variable; only things that are objects (tokens, reminders,
  shrouds) keep colours of their own. Titles and token names are Dumbledor (`--display`), the
  rest Trade Gothic LT where the machine has it (`--body`; see `public/fonts/README.md`).
- **Few words.** A pane has a title or it has nothing; no line of explanation goes under one. A
  pane for choosing a token is a `TokenBox` and only that: each team a centred block, a gap
  between blocks, the whole laid out by `boxLayout` to a pleasant rectangle with tokens as big as
  fit (so a sparse box is a box of big tokens), scrolling inside itself only at the smallest size.
  A token under the pointer shows its ability. Where a character's alignment can be set, an
  `AlignmentCycle` button (Default, Good, Evil) goes in the pane's footer.
- **Seats are handled on the ring.** Naming, moving and removing one are its nameplate and a
  drag; the Seats pane only adds in bulk and clears, and `A` asks for one name and adds it.
- **The ring is a circle.** Spare width is left empty, which is where the panels sit.
- **The Characters tab is a script sheet.** One column, no rules between rows: a character's
  picture, its name with the pictures of those it owns a jinx with (`jinxesOwnedBy`), its ability
  with `[setup text]` bold. The script's Fabled and Loric are teams like the rest. Last, out of their teams, the
  Djinn with every jinx on the script and the Bootlegger with the rules in `_meta.bootlegger`.
- **A small screen is asked for in one place.** `store/screen.ts`: `useCompact` (a phone, upright or
  on its side; the stylesheet's last section asks the same media query) and `useTouch` (nothing to
  hover with). Compact, the toolbar is one row with a menu, the panels are sheets put up one at a
  time from `grim/Dock.tsx`, and the table's summary is drawn outside the ring. On touch there are
  no ability cards, no key hints and no hotkey table, and a dropzone offers a paste button.
- **A game travels as a state.** `game/state.ts` strips a game to its table (`GrimoireState`, in
  `clocktower/state.ts`, which the bot shares) and `clocktower/pack.ts` makes one URL-safe line of
  it. Loading lays a state over the game on the table through `apply`, so Undo takes it back.
- **A different script clears the grimoire** (`setScript`), as Clear does: seats and notes stay.
- **Notes are the game's**, a list on `Game`; typing one is not put in the undo history.
- **A background is the game's, the picture is not.** `Game.background` is an address or the id of
  a picture kept in IndexedDB (`store/assets.ts`: drawn down to 2560px, written as WebP, named by
  its hash, dropped at startup once no game uses it). A state carries an address and never a kept
  picture; an exported file carries the pictures its games use as data URLs under `assets`.
- **Games are kept as files are.** Folders and where each game sits are a `Library` beside the
  games (`game/library.ts`, pure), never part of a `Game`. A game exports as itself, a folder as
  one `grimoire.folder` file with everything beneath it, and an import reads either, or a list of
  either, to any depth, giving a new id to any game already here.
- **Night sheets show the whole script** and dim the characters nobody holds.
- **A change is a function.** Components never edit a game; they call `apply(change)` with one of
  the functions in `game/reduce.ts`. The store stamps the time and keeps the undo history, so
  anything done through `apply` can be undone, and a change that returns the same game is not
  recorded.
- **The script is stored raw** on the game and parsed on reading (`scriptOf`, memoised), so a
  fix to the shared parser reaches games already saved.
- **Hidden means not drawn.** With the grimoire hidden, `Grim` renders the town square: names,
  and alive / dead / dead with the vote used. Characters, reminders, bluffs and night numbers are
  not in the DOM at all, so a shared or mirrored screen has nothing to leak.
- **The reveal is a table of its own.** Mode `6` tells the end of the game on a dimmed page: every token
  a blank of the theme's, turned by a press, with no summary, no shrouds, no + and no ability cards. What is
  done there lives on `Game.reveal` (`game/reveal.ts`) and never on the seats: `surfaceOf` lays it
  over the seats as a game, so the ordinary changes run against it through `onTable`, which the
  token and reminder panes use. A turned token's press changes what it is (a right click does on
  either side); a name's press adds a reminder. A token still down is not looked up, so it is not
  on the page. Leaving keeps the reveal; Start over in the toolbar wipes it, as does dealing or
  clearing. Only the modes, settings, Escape, undo (which stops at the reveal's start) and the reveal's own
  keys are live there (`usable` in `hotkeys/actions.ts`), which is how `E` can be two things.
- **Storage is read defensively.** Whatever an older build left in `localStorage` goes through
  `reviveGame`, which fills in what is missing and drops what is not a game. A new field on
  `Game` or `Seat` needs a default there.

## Adding a hotkey

Add a row to `ACTIONS` in `hotkeys/actions.ts` (id, group, label, default binding) and give the
id something to do in `hotkeys/run.ts`; the compiler insists on the second. The settings pane
draws its table from the list, and a test fails if two defaults that are ever live together share
a key (a key for the reveal alone goes in `REVEAL_ONLY`). Bindings match the
physical key (`event.code`), so they mean the same on any layout, and Ctrl and ⌘ are one modifier.

## Icons and data

`clocktower/data/icons.json` pins a commit of The Pandemonium Institute's release repository and
lists every character icon in it. `sync-icons.ts` runs before `dev` and `build`, downloads what
is missing from that commit and asks GitHub's API for nothing. A homebrew character's icon is the
URL its script entry gives; a character with none falls back to its team's glyph. To move to newer
data, run `bun clocktower/data/refresh.ts` from the root and commit the result.

## Deploying

Cloudflare Pages, built from this repository:

- Build command: `bun install --frozen-lockfile && bun run grimoire:build`
- Output directory: `grimoire/dist`
- Custom domain: `bureaucrat.app`

Nothing else is configured: there are no environment variables and no functions.
`api.bureaucrat.app` stays on the bot's tunnel and has nothing to do with this.

Blood on the Clocktower and its characters and artwork belong to The Pandemonium Institute and
are used under its Community Created Content Policy. This is an unofficial tool.
