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
    night.ts            #   who wakes and in what order
    reminders.ts load.ts
  store/                # zustand: games (persisted, with undo), settings (persisted), ui (the open pane)
  hotkeys/              # actions.ts is the registry, bindings.ts the pure matching, run.ts what each does
  components/           # Token, Icon, Modal, CharacterGrid, Controls
  grim/                 # the page: Grim (ring, drag, town square), Toolbar
  panes/                # one file per pane; Panes.tsx picks the open one
  styles/app.css
tests/                  # bun test, pure modules only
```

## How it fits together

- **The grimoire is the page.** Everything else is a pane over it (`store/ui.ts` holds at most
  one), translucent so the table stays in sight.
- **A change is a function.** Components never edit a game; they call `apply(change)` with one of
  the functions in `game/reduce.ts`. The store stamps the time and keeps the undo history, so
  anything done through `apply` can be undone, and a change that returns the same game is not
  recorded.
- **The script is stored raw** on the game and parsed on reading (`scriptOf`, memoised), so a
  fix to the shared parser reaches games already saved.
- **Hidden means not drawn.** With the grimoire hidden, `Grim` renders the town square: names,
  and alive / dead / dead with the vote used. Characters, reminders, bluffs and night numbers are
  not in the DOM at all, so a shared or mirrored screen has nothing to leak.
- **Storage is read defensively.** Whatever an older build left in `localStorage` goes through
  `reviveGame`, which fills in what is missing and drops what is not a game. A new field on
  `Game` or `Seat` needs a default there.

## Adding a hotkey

Add a row to `ACTIONS` in `hotkeys/actions.ts` (id, group, label, default binding) and give the
id something to do in `hotkeys/run.ts`; the compiler insists on the second. The settings pane
draws its table from the list, and a test fails if two defaults share a key. Bindings match the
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
