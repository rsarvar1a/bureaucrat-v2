# Grimoire

A digital grimoire for a Storyteller running a game in the room: seats in a ring, tokens,
reminders, the night order. It is a static site, served at `bureaucrat.app`. There is no server
behind it and nothing leaves the browser: every game is kept in `localStorage`, several side by
side, and moves between browsers only as an exported file.

React, Vite and Zustand; plain CSS. It knows no game of its own: a game comes from a **rulepack**
(see Rulepacks below). Of `../shared/clocktower/`, shared with the bot, the app imports only the contract
a game crosses on (`state`, `pack`), and ESLint enforces it.

```sh
bun run grimoire:dev            # from the repository root: the bundled packs, then the dev server
bun run grimoire:build          # the bundled packs, then frontend/grimoire/dist
bun run grimoire:pack:official  # Clocktower with its official art, for your own table (see Rulepacks)
bun test grimoire               # the pure modules
```

## Structure

```
scripts/
  clocktower-pack.ts    # Blood on the Clocktower as a rulepack, from frontend/shared/clocktower/data (pure)
  community-icons.ts    # the community playtest icons, downloaded once and drawn down (.cache/)
  build-packs.ts        # writes the pack the site carries into public/packs/ (gitignored)
  build-official-pack.ts  # the same pack with the official art, into private/ (gitignored)
  example-pack.ts draw.ts  # Harbour Lights, the worked example, and its drawn pictures
  official/life/        # the town square's pictures, for that pack alone
public/packs/           # the bundled packs and index.json; public/_headers is Cloudflare's cache policy
src/
  pack/                 # pure: what a rulepack is and everything asked of one
    types.ts revive.ts  #   the format; reading a file defensively
    rules.ts            #   types, alignments, describe, iconsOf, setupCounts
    script.ts night.ts jinxes.ts  #   a script read against a pack; who wakes; jinxes
    blank.ts            #   the pack of nothing, for a game with none yet
  game/                 # pure: no React, no DOM, all of it tested
    types.ts            #   Game, Seat, Reminder, ScriptChoice
    reduce.ts           #   every change to a game, as Game → Game
    script.ts           #   the script a game plays, lookups over script and pack
    layout.ts           #   the ring, and what dropping a dragged seat does
    library.ts          #   folders of games: frontend/shared/library with the games' own file shapes
    night.ts            #   who wakes and in what order
    reveal.ts           #   the reveal: a table of its own over the game's seats
    reminders.ts load.ts
  store/                # zustand: games (persisted, with undo), packs (IndexedDB, index persisted),
                        #   settings (persisted), library (kept scripts, folders of packs and themes),
                        #   defaults (what the site files once), ui (the open pane)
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
- **Panels flank the ring.** A panel for each of the pack's trays on the left, the extras and under
  them the bluffs (`under`: a panel docked beneath another begins where that one, or its tab, is
  measured to end), the notes at the foot, and the script (characters, first night, other nights) on
  the right. The ring never moves for them: it stays in the middle, or as far to one side as the
  `ringShift` setting puts it, and they lie beside it. Dragged by the
  header they float, dragged by an edge or a corner they resize (double-click to reset), and each folds to a tab
  at its edge and comes back as it was. Where they are is a setting, not part
  of a game.
- **Reminders live on the ring.** Each seat's stack runs from its token towards the middle. The
  next free place is a hover zone where a + slides in and opens the reminder menu; a placed
  reminder shows a trash (and, if custom, a pencil) on hover, and drags to any place in any stack.
- **Paper by default.** The stylesheet's `:root` is the light theme (a parchment ground with a
  faint grain); `data-shapes`, `data-contrast` and `data-still` on the root are Settings' Accessibility
  switches (a shape per type and a second ring for the second side, by their place in the pack; solid
  panes and strong lines; no motion), the last two on as well where the system asks. `data-theme="dark"` on the root, set from Settings, swaps the variables. A colour
  that differs between the two is a variable; only things that are objects (tokens, reminders,
  shrouds) keep colours of their own. Titles and token names are Dumbledor (`--display`), the
  rest Trade Gothic LT where the machine has it (`--body`; see `public/fonts/README.md`).
- **Few words.** A pane has a title or it has nothing; no line of explanation goes under one. A
  pane for choosing a token is a `TokenBox` and only that: each team a centred block, a gap
  between blocks, the whole laid out by `boxLayout` to a pleasant rectangle with tokens as big as
  fit (so a sparse box is a box of big tokens), scrolling inside itself only at the smallest size.
  A token under the pointer shows its ability. Where a character's alignment can be set, an
  `AlignmentCycle` button (Default, then each of the pack's alignments) goes in the pane's footer.
- **Seats are handled on the ring.** Naming, moving and removing one are its nameplate and a
  drag; the Seats pane only adds in bulk and clears, and `A` asks for one name and adds it.
- **The ring is a circle.** Spare width is left empty, which is where the panels sit.
- **The Characters tab is a script sheet.** One column, no rules between rows: a character's
  picture, its name with the pictures of those it owns a jinx with (`jinxesOwnedBy`), its ability
  with `[setup text]` bold. The script's extra types are teams like the rest. Last, out of their teams, the
  characters the pack's `sheet` names: one with every jinx on the script, one with the rules in
  `_meta.rules` (or `_meta.bootlegger`).
- **A small screen is asked for in one place.** `store/screen.ts`: `useCompact` (a phone, upright or
  on its side; the stylesheet's last section asks the same media query) and `useTouch` (nothing to
  hover with). Compact, the toolbar is one row with a menu, the panels are sheets put up one at a
  time from `grim/Dock.tsx`, and the table's summary is drawn outside the ring. On touch there are
  no ability cards, no key hints and no hotkey table, and a dropzone offers a paste button.
- **A game travels as a state.** `game/state.ts` strips a game to its table (`GrimoireState`, in
  `frontend/shared/clocktower/state.ts`, which the bot shares) and `frontend/shared/clocktower/pack.ts` makes one URL-safe line of
  it. Loading lays a state over the game on the table through `apply`, so Undo takes it back.
- **A different script clears the grimoire** (`setScript`), as Clear does: seats and notes stay.
  So does a different rulepack (`setPack`).
- **Notes are the game's**, a list on `Game`; typing one is not put in the undo history.
- **A background is the game's, the picture is not.** `Game.background` is an address or the id of
  a picture kept in IndexedDB (`store/assets.ts`: drawn down to 2560px, written as WebP, named by
  its hash, dropped at startup once no game uses it). A state carries an address and never a kept
  picture; an exported file carries the pictures its games use as data URLs under `assets`.
- **The library is one pane of four tabs** (`M`, Library on the toolbar with the game's name beside
  it; `panes/LibraryPane.tsx`): Games, Scripts, Rulepacks and Themes, each the same pane of files and
  folders (`frontend/shared/library/Files.tsx`), as Feynmann's library is. Keeping house (new,
  rename, folders, order, import, export, delete) happens there and nowhere else; the Script pane and
  Settings only choose from what is kept, through a field that suggests as it is typed in
  (`shared/library/Pick.tsx`). Several are chosen with Ctrl and Shift, by the mouse or the arrow
  keys, and cut, copied, exported, deleted or dragged into a folder together. The one in use is
  tagged Active in every tab.
- **Scripts are kept, and copied in.** A script that comes into the Script pane by any road is kept
  in the library (`layScript` in `store/library.ts`; `shared/library/scripts.ts`); a game takes a copy,
  so a file or a state is whole without the library. A game brought from elsewhere on a script the
  library lacks offers Save to library.
- **Defaults are filed once** (`store/defaults.ts`): the preset themes in _Default themes_, the
  rulepacks the site carries in _Default rulepacks_, a copy of each script of every rulepack kept in
  _Default scripts_. What is moved out or thrown away is not handed back; one of the site's rulepacks
  that is removed and added again is filed there again. The Script pane's edition
  buttons are the pack's own, never the copies; a faithful copy used from the library is that edition.
- **Themes are edited in the library.** Edit in the Themes tab opens the editor (`panes/ThemeEditor.tsx`
  over `shared/theme/ThemeEditor.tsx`); Settings keeps Light, Dark or Custom and which kept theme.
- **Games are kept as files are.** Folders and where each game sits are a `Library` beside the
  games, never part of a `Game`. The library and its pane are `frontend/shared/library/` (pure
  `library.ts`, `Files.tsx`, `files.css`), which Feynmann gives its scenarios; `game/library.ts` and
  `panes/GamesPane.tsx` (the Games tab) say only what is a game's own (its file shapes, pictures, carried packs). A
  change to how files and folders behave goes there, once. A game exports as itself, a folder as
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

## Rulepacks

The grimoire knows no game. Everything that is a game (its characters, what their types and sides
are called, the pictures, the night order, the setup table, the names of the trays) is a
**rulepack**: one JSON file, kept by the browser, managed in the library's Rulepacks tab and chosen
for a game in the Script pane. `Game.pack` is
the id of the pack a game is a game of.

- **The packs.** The site carries one: _Blood on the Clocktower (community icons)_, built from
  `frontend/shared/clocktower/data` into `public/packs/` on every `dev` and `build` (`scripts/build-packs.ts`) and
  fetched only when someone adds it. Its pictures are the community's playtest icons
  (`scripts/community-icons.ts`: read from the repository and commit `community-icons.json` pins,
  drawn down from 539px to 256px with `sharp`, cached in the git-ignored `.cache/`, so only the
  first build reaches the network); the pack's notice credits them. Two more are built on your
  own machine into the git-ignored `private/` and imported by hand:

  ```sh
  bun run grimoire:pack:official   # Clocktower with the release's own icons and the town square's pictures
  bun run grimoire:pack:example    # Harbour Lights, the worked example of the format
  ```

  Every printing of Clocktower has the id `clocktower`, so a game of one is a game of the other.
  Packs of one id are kept side by side, told apart by variant (`packKey`): a press on another
  printing changes what the game is drawn with (`usePacks.use`, remembered per pack id in
  `using`) and leaves the table as it is. Only a pack of another id clears it. Nothing is compiled into the app: a new browser has no
  pack, its first game is of none (`NO_PACK`), and the page asks for one.

- **Where a pack lives.** Whole, in IndexedDB (`store/packs.ts`; the official one is 11 MB, which
  `localStorage` cannot hold), with a small index in `localStorage` so the list draws at once. The
  pack of the game on the table is read at startup and on switching; its `data:` pictures become
  blob addresses once, so a token costs no decoding of base64.
- **A theme may carry a stylesheet.** `CustomTheme.css` is appended to the page as a `<style>` while
  the theme is on, after everything else. It is edited in Monaco (`components/CssEditor.tsx`),
  imported lazily and piece by piece (CSS only, no other language) through the `monaco-vs` alias, so
  none of it is in the main bundle; where it cannot be fetched a plain field stands in. A theme
  file from someone else can therefore restyle anything, and its `url()`s are fetched.
- **Bold inside a sentence is `<b className="stress">`**, never `strong`: a `strong` is a name and is
  styled as one (the in-play colour on the sheet, the title face on a card).
- **State is said in `data-` attributes**, for a stylesheet of the user's own to key on: the table on
  the root (`data-pack`, `data-script`, `data-night`, `data-players`, `data-grim`), a character
  wherever one is drawn (`marks` in `components/paint.ts`: `data-character`, `data-team`,
  `data-alignment`, `data-turned`, `data-setup`), a seat's `data-life`, `data-seat`, `data-named`,
  `data-vacant` and `data-reminders`, a pane's `data-pane`, a panel's `data-panel`, a toolbar
  button's `data-action`. One our own stylesheet has no rule for is listed in `HOOKS`
  (`game/stylesheet.ts`) so the CSS editor offers it. An attribute may only say what its element
  already shows: a seat says nothing of its character while the grimoire is hidden or it lies face down.
- **Saving a file asks where.** Every export goes through `saveFile` (`store/save.ts`, from
  `frontend/shared/library/save.ts`), which opens
  the browser's save dialogue and falls back to a plain download where there is none (Firefox,
  Safari). Never build a download link in a pane.
- **A game may carry its pack.** One checkbox (`carryPack` in settings, shown in the library's Games tab beside
  Export and in State) puts the rulepack a game is drawn with into what leaves the browser: an
  exported file under `packs`, a gamestate under `rulepack` (`store/carried.ts`). Reading either
  keeps the pack beside those already here, so the game opens in a browser that never had it. It
  is megabytes with pictures, which is why it is asked for. The bot passes over `rulepack`.
- **A game whose pack is not here** is not drawn. `PackGate` (the greeter both sites show, to the
  word: `frontend/shared/library/PackGate.tsx` with `gate.css`) lists the packs there are to choose,
  add or import, and for a game that names one says which it is waiting for (a pack of another
  id added meanwhile is kept and the game left alone; only a press on it changes the game).
  Every game saved before there were rulepacks revives as a game of `clocktower` (`LEGACY_PACK`),
  so the gate with its one press is the whole migration. Only the library, Settings and Escape are live
  at the gate (`keptAtGate`). A printing the list names that storage turns out not to hold is struck
  from the list when it is read (`held` in `store/packs.ts`), so it is offered to be added again;
  deleting the printing in use draws the game with another printing of the pack if one is kept,
  and brings the gate up if none is.
- **A pack is passed, never reached for.** Every pure function takes the pack first:
  `describe(pack, c)`, `iconsOf(pack, c, alignment)`, `setupCounts(pack, n)`,
  `parseScript(raw, pack)`, `nightOrder(pack, script, night, held)`, `jinxesFor(pack, chars)`.
  Components get it from `useTable()` (game, pack, parsed script, lookup). Nothing in `src/` names
  a type, a side or a character: a colour is a CSS variable set inline (`components/paint.ts`:
  `--team`, `--side`, `--side-tone`), a label is the pack's.
- **What a pack lacks is not offered.** No `trays.bluffs`: no bluffs, no `B`. No `extra` type: no
  third mode. No `night`: no night tabs, no badges. No `setup`: no counts and no Shuffle. No
  alignments: no alignment button. `offered` and `labelOf` in `hotkeys/actions.ts` decide it for
  the toolbar, the keys and the hotkey table alike, from `hasOf(pack, script)`.
- **A script is still the script tool's JSON.** `pack/script.ts` reads it against the pack: an id
  the pack knows takes the pack's words, a homebrew entry its own, and its `team` is matched to a
  type by id, label, plural or alias (so `traveller` and `Townsfolk` both land).
- **Read defensively.** `revivePack` refuses a file with no id, name, types or characters, saying
  why, and otherwise drops what does not hold together (a character of no known type, a script or
  night entry naming nobody, a picture that is not a picture). SVG is only ever an `<img>` source.

### The format

```jsonc
{
  "format": "grimoire.rulepack",
  "version": 1,
  "id": "my-game", // lowercase letters, digits, hyphens; what a game remembers
  "name": "My Game",
  "variant": "second printing",
  "author": "…",
  "description": "…",
  "notice": "Whose game this is. Shown at the foot of Settings while the pack is in use.",

  "alignments": [
    // the sides; may be empty
    { "id": "good", "label": "Good", "color": "#4d9bff", "tone": "good" },
  ],
  "types": [
    // in the order they are listed everywhere
    {
      "id": "townsfolk",
      "label": "Townsfolk",
      "plural": "Townsfolk",
      "alignment": "good", // what a character of the type starts as, or null
      "role": "dealt", // dealt: goes in the bag · seated: holds a seat, never dealt
      //   · extra: off the ring, in the extras tray
      "tone": "good", // which theme colour it wears: good, outsider, minion, evil,
      //   traveler or accent; or "color": "#…" for one of its own
      "icons": { "base": "house", "byAlignment": { "evil": "house-red" } },
      "symbol": "house", // optional: what stands for the type itself (Settings, Accessibility)
      //   where "icons" would not tell it from another type's
      "aliases": ["villager"],
    }, // other spellings a script file may use for it
  ],
  "characters": [
    {
      "id": "chef",
      "name": "Chef",
      "type": "townsfolk",
      "ability": "…",
      "reminders": ["…"],
      "remindersGlobal": ["…"],
      "setup": false, // true: marked as changing the setup
      "night": { "firstReminder": "…", "otherReminder": "…" },
      "icons": { "base": "chef", "byAlignment": { "good": "chef-g", "evil": "chef-e" } },
      "jinxes": [{ "id": "other", "reason": "…" }],
    },
  ],
  "scripts": [{ "id": "first", "name": "First Script", "color": "#9b2218", "characters": ["chef"] }],

  "setup": { "table": { "5": { "townsfolk": 3, "minion": 1 } } }, // dealt types per player count
  "night": {
    "first": ["dusk", "chef", "dawn"],
    "other": ["dusk", "dawn"], // ids, in waking order
    "markers": { "dusk": { "name": "Dusk", "first": "…", "other": "…", "icon": "moon" } },
    "frame": { "first": ["dusk", "*", "dawn"], "other": ["dusk", "*", "dawn"] },
    // for a script that numbers its own nights: where its
    //   characters (*) go among the markers
  },
  "trays": {
    "bluffs": { "label": "Demon bluffs", "count": 3, "types": ["townsfolk"] },
    "extras": { "label": "Fabled" }, // the tray of the extra types, and the name of mode 3
  },
  "sheet": { "jinxes": "djinn", "rules": "bootlegger" }, // the characters that head those sections
  "fallback": { "base": "unknown" }, // the picture of a character whose type is not the pack's
  "life": { "alive": "…", "dead": "…", "spent": "…" }, // town square pictures; drawn if absent
  "images": { "chef": "data:image/webp;base64,…" }, // every picture, by the key used above
}
```

Only `format`, `version`, `id`, `name`, `types` and `characters` are required. A picture is a
`data:` address (PNG, JPEG, WebP, GIF, AVIF, SVG) or an `https` one; `data:` keeps the file whole
on its own. A token shows the first of: the character's picture for its alignment, its plain one,
then its type's the same way.

### Writing one

Start from the example: `bun run grimoire:pack:example` gives _Harbour Lights_ as a file, and
`scripts/example-pack.ts` is the same thing with comments. Change the id, then the types, then the
characters; leave out whatever your game does not have. Import the file to try it: a file that
does not read says why, and importing again under the same id replaces the last.

## Clocktower's data

`frontend/shared/clocktower/data` is the release data of Blood on the Clocktower, shared with the bot. The app
reads none of it (ESLint: `src/` may import only `state` and `pack` from `frontend/shared/clocktower/`); the two
Clocktower builders in `scripts/` do. `icons.json` pins a commit of The Pandemonium Institute's release
repository and lists every icon in it, which is what `pack:official` downloads into
`private/icons/`, once. To move to newer data, run `bun frontend/shared/clocktower/data/refresh.ts` from the root,
commit the result, and build the official pack again.

## Deploying

Cloudflare, built from the root of this repository as a Worker of static assets (`wrangler.jsonc`):

- Build command: `bun install --frozen-lockfile && bun run grimoire:build`
- Deploy command: `bun run grimoire:deploy` (`wrangler deploy --config frontend/grimoire/wrangler.jsonc`)
- Version command, for branches other than `main`: `bun run grimoire:version` (`wrangler versions upload`, same config)
- What is served: `frontend/grimoire/dist`, named in `wrangler.jsonc`
- Custom domain: `bureaucrat.app`

The dashboard names those three scripts and no path, so moving this folder again changes nothing there.

Nothing else is configured: there are no environment variables and no functions.
`api.bureaucrat.app` stays on the bot's tunnel and has nothing to do with this.

Blood on the Clocktower and its characters belong to The Pandemonium Institute; the pack the site
carries is offered under its Community Created Content Policy, says so in Settings while in use,
and is not affiliated with or endorsed by it. Its icons are the community playtest set at
github.com/tomozbot/botc-icons, which has no licence of its own and says they are for use in
unofficial tools and copyright their respective owners. The official art is in nothing deployed.
