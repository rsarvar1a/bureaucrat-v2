# Bureaucrat v2

Discord bot built with Bun, TypeScript, discord.js, Drizzle ORM, and Postgres. The same repository
holds two static sites under `frontend/` (see Grimoire and Feynmann below), as Bun workspaces.

## Runtime

Default to using Bun instead of Node.js.

- Use `bun <file>` instead of `node <file>` or `ts-node <file>`
- Use `bun test` instead of `jest` or `vitest`
- Use `bun install` instead of `npm install` or `yarn install` or `pnpm install`
- Use `bun run <script>` instead of `npm run <script>` or `yarn run <script>` or `pnpm run <script>`
- Use `bunx <package> <command>` instead of `npx <package> <command>`

## Project Structure

`bureaucrat/` is the bot and `frontend/` the sites. The bot's tree is layer-first. `engine/` is
reusable machinery, `impl/` is this bot, and `schema`/`drizzle`/`utilities`/`strings` sit beneath
both. `frontend/shared/clocktower/` is beneath everything: the rules and official data of the game
itself, shared with the grimoire, and the one thing under `frontend/` the bot imports (so the one
thing of it, besides the three manifests, that `.dockerignore` lets into the bot's image). The
arrows only point downwards, and ESLint enforces it (`eslint.config.ts`).

```
index.ts                         # Entrypoint (initialize, then log in)
docker/entrypoint.ts             # Applies migrations, watches .env, then imports index.ts
bureaucrat/
  app.ts                         # Named startup hooks
  engine/discord/                # Views, commands, components, elements, reply (see engine/README.md)
  impl/                          # This bot (see impl/README.md)
    acl/                         # Permission catalogue, archetypes, resolver, cache
    discord/{access,guards}/     # Actor extraction; ViewGuards and the command path rule
    discord/{commands,views}/    # *.cmd.ts and *.view.ts, globbed by registry/
    discord/handlers/            # Top-level client event handlers
    discord/registry/            # Where the frameworks meet the implementation
  schema/**/*.sql.ts             # Drizzle schema definitions (convention)
  drizzle/                       # Parameterized query/mutation helpers
  strings/                       # Every word the bot says, under `S.<area>` (imports nothing)
  utilities/                     # db, logger, env typings
  tests/                         # Mirrors the source tree
frontend/
  grimoire/                      # The grimoire: a React + Vite workspace (see its README.md)
  feynmann/                      # Feynmann: a scenario editor for the formal model (see its README.md)
  shared/                        # What the two sites have in common: theme/ (tokens, themes, the editor), hotkeys/, ui/, sheet/ (script sheet, night order)
    clocktower/                  # The game's own rules, pure: script parsing, night order, jinxes, setup; the bot reads it too
      data/                      # Official characters, night sheet, jinxes, icon manifest (see its README)
migrations/                      # Generated SQL (committed to git)
docs/interactions/               # ADRs for the view framework
docs/queries/                    # Hand-run SQL for watching prod (offsite throughput, errors, player stats)
docs/tools/                      # stub-bot.ts: a stub player for the bot interface
ctl/                             # bureaucratctl, the systemd unit, prodsql
```

## Database

- **ORM**: Drizzle ORM with the `postgres-js` driver (`drizzle-orm/postgres-js`).
- **Migrations**: Schema files go in `bureaucrat/schema/**/*.sql.ts`.
  - `bun run db:generate` -- generate SQL migrations from schema changes (dev-time, commit the
    output; the pre-commit hook runs it when a schema file is staged). Rename the generated folder
    per CONTRIBUTING.md.
  - `bun run db:migrate` -- apply pending migrations. `docker/entrypoint.ts` does this on startup
    and deliberately does **not** generate: drizzle-kit prompts without a TTY and would hang.
  - `drizzle-kit` is a devDependency used for generation and migration, not by the bot itself.
- **Connection**: Uses `DATABASE_URL` env var. See `.env.example`.
- **Blobs**: the script's JSON and PDF are `jsonb` and `bytea` columns in `core`. Read the bytes
  only from a command that serves them (`/game script`); a summary query leaves them out.

## Local Development

Local dev runs in Docker via `docker-compose.yml`:

- `bureaucrat` service: builds from `docker/bureaucrat.Dockerfile`, mounts the repo at `/app`
- `postgres` service: postgres:18 with healthcheck, data persisted in a named volume
- `DATABASE_URL` is constructed by docker-compose from the `POSTGRES_*` vars in `.env`

Copy `.env.example` to `.env` and fill in `DISCORD_TOKEN` to get started.

The container hot-reloads on source changes and restarts itself when `.env` changes. Because it
runs as root, anything it writes into the bind mount (a generated migration, say) is root-owned on
the host; generate migrations from the host instead.

## Production

Production is the same compose stack with `docker-compose.prod.yml` laid over it: no source mount,
no watch mode, Postgres published on the host's loopback only (an SSH tunnel reaches it), logs capped, and every variable the bot reads named there and
interpolated from the host's `.env` at `up` time (`.env` never enters the image). The checkout lives
at `/root/bureaucrat-v2`; `ctl/bureaucratctl` is the only way the stack is invoked (`up`/`down`
from the systemd unit it installs from `ctl/bureaucrat.service`, `deploy` for a release, which
waits for the bot's "Logged in as" line). A barebones `.env` is `ctl/env.example`: the token, the
client id and the Postgres credentials. With `API_PORT` and a `TUNNEL_TOKEN` there too, the stack also
runs `cloudflared` (the overlay's `tunnel` profile, which `bureaucratctl` turns on), and the bot
interface is served at `api.bureaucrat.app` through a Cloudflare Tunnel; no port is published.

The offsite archive (`/game offsite`) copies an ended game into another server the bot is also in.
`/archives offsite manage` maps each on-server archive family (a category chain: `Archives 1…N`, a
Hall of Fame, a queue's archive) to a destination category there (`OffsiteSource` →
`OffsiteDestination`, `impl/discord/games/offsite/mappings.ts`); a game goes to the destination of
the family its channel sits in, or else of the archive it is to be filed in, and an unmapped one is
not copied. Families pointed at the same chain share one destination. There the bot needs View
Channel, Manage Channels, Manage Webhooks, Manage Threads, Send Messages (and in Threads), Create
Public Threads, Attach Files, Embed Links, Manage Messages and Read Message History on the
category; the pane checks and says which are missing. The copy is a background job driven from
`GameExport` rows, one per game and destination (null for the read-only `/game export`), so a
restart resumes it and a game promoted into a second mapped family gets a second copy; that
export clones the first one's read in the database rather than reading Discord again.
Reading and copying have separate slots (`offsite/schedule.ts`): `OFFSITE_READERS` (default 4),
since reading spends the bot's own request budget, and `OFFSITE_WRITERS` (else the older
`OFFSITE_CONCURRENCY`, else 4), since each copy writes through its own webhook. Never two jobs of one
game run at once. Discord lets a server gain only so many threads at a time (about twenty in five
minutes); a copy that meets the limit fills and closes the threads it has, then is deferred
(`offsite/gate.ts`, `GameExport.notBefore`) and gives its slot back, so waiting writers never starve
the rest. The rejection is scoped to that one call (`rest/reject.ts`): everything else still waits a
limit out. The database pool (`DATABASE_POOL_SIZE`, else sized from both in `utilities/pool.ts`)
follows them. `/archives offsite copy` copies the channel it is run
in, adopting one the record does not know (an older bot's game) as a bare ended game first
(`offsite/adopt.ts`). `/archives manage` can turn on copying every game as it ends
(`GuildSettings.offsiteAuto`, acted on at the end of `endGame`) and whether private threads go into
the copy (`offsitePrivate`, off by default: the reader always reads them, the writer leaves them
unmarked, and turning the setting on or a later sync sends finished copies back for just those).
Copied threads open among the channel's messages where they began, and are archived at the end.
Archiving what is already filed is two steps (`offsite/steps.ts`). `/archives read` reads every
channel of one archive chain into the record (a read-only export each, adopting unknown channels),
which needs no off-server archive and is all `/stats messages` counts from. `/archives offsite
sync` is the write step alone: it queues every read game across the mapped archives that its
destination lacks, the engine cloning the read rather than reading Discord, counts the unread ones
for `/archives read`, and flags each destination for a reflow, which the offsite engine performs once its queue
drains (`OffsiteDestination.reflowPending`).

Archive categories, on-server and offsite, are chains (`impl/discord/games/archives/`): the
configured category is a seed (`Archives`); when it fills, it is renamed `Archives 1`, `Archives 2`
is created above it with the same overwrites and the setting moves along, and so on upward. The
chain reads top-down, newest first. Placing a channel in a chain (`placeInChain`) and reflowing one
hold that chain's in-process lock and read it fresh, so concurrent copies cannot both take the last
slot or both make the next link; a category Discord still calls full is skipped and room found again. `/archives reflow` and `/archives offsite reflow` put every
channel across a chain in date order (by the record's end date on-server, by the name's stamp
offsite), making categories as needed.

`/stats` reads results live (`listPlayerResults`) and message counts from the rollups in
`schema/core/stats.sql.ts`, per game from its largest export. Scanning `ExportMessage` is too slow for a
view, so `games/stats/refresh.ts` recounts a game whose largest export has changed, on each
`/stats messages` render, and the first one in a server can take seconds. `docs/queries/playerstats/`
keeps the same 2-day stretch of play by hand. `GuildSettings.statsNormalization` is the threshold
a win rate over fewer games is padded up to, half of the missing games won and half lost. `GuildSettings.statsRanking`
(`/admin config`, Stats) turns `/stats ranking` off for a whole server. Both lists narrow to humans, bots or
both (`games/stats/kinds.ts`, by `isVirtual`).

## Grimoire

`frontend/grimoire/` is a local-play digital grimoire served statically at `bureaucrat.app` (Cloudflare,
built with `bun run grimoire:build` into `frontend/grimoire/dist` and deployed with
`bun run grimoire:deploy` (a preview of another branch with `bun run grimoire:version`), which read
`frontend/grimoire/wrangler.jsonc`; the bot's box is not involved).
It has no server: games live in the browser's `localStorage`. It is a workspace with its own
`package.json` and `tsconfig.json` (DOM libs; the root config excludes it), and it may import
`frontend/shared/clocktower/` and nothing of `bureaucrat/`. The bot's image copies only its manifest, which the
lockfile needs. It knows no game: a game is a rulepack (`src/pack/`, one JSON file kept in
IndexedDB), passed to every pure function and never reached for, and `src/` may import only
`state` and `pack` from `frontend/shared/clocktower/` (ESLint). No pack is compiled in: a new browser is asked for one. Clocktower with the community
playtest icons is built from `frontend/shared/clocktower/data` into `public/packs/` on every build
(`scripts/community-icons.ts` downloads them once into the git-ignored `frontend/grimoire/.cache/` and
shrinks them with `sharp`), and with the official art only by `bun run grimoire:pack:official`
into the git-ignored `frontend/grimoire/private/`, which must never be committed or deployed.
`scripts/example-pack.ts` is the worked example and the tests' second game. Its state is pure functions over a `Game` (`src/game/reduce.ts`) applied through
one store call that keeps undo; a hotkey is a row in `src/hotkeys/actions.ts`; with the grimoire
hidden nothing secret is rendered. Structure and conventions are in `frontend/grimoire/README.md`.

A game crosses between the two as a state (`frontend/shared/clocktower/state.ts`, the contract) packed into one
URL-safe line (`frontend/shared/clocktower/pack.ts`: deflate, then base64url behind `grim1.`). The grimoire's State
pane copies one out and lays one over the game on the table. The bot reads one on the seating
window's Upload grimoire (`games/grimoire-state.ts`, which reduces it to the `LiveSeat` a
clocktower.live upload becomes, so matching and applying are shared, and still reads that site's
JSON) and makes one on the town square's Download grimoire: the published square for anyone, the
seating as it stands with true roles for a Storyteller, ephemeral either way.

Anything both the bot and the grimoire need to know about the game goes in `frontend/shared/clocktower/`, which
imports nothing and touches no network: `parseScript`, `nightOrder`, `jinxesFor`, `setupCounts`,
`describe` (a character's ability and reminders, the script's own words before the official ones).

## Feynmann

`frontend/feynmann/` is a second static React + Vite workspace (`bun run feynmann:dev`, port 5183): an editor
for scenarios in the formal model of abilities kept under `docs/causal/`. Its engine
(`src/engine/`, pure and tested) is a function from a world and a mutation to a world; the app keeps
a game tree of mutations, so undo, redo and variations are moves in the tree. It imports nothing of
`bureaucrat/`, `frontend/grimoire/` or `frontend/shared/clocktower/` (ESLint): a game reaches it as a rulepack of its own
format (`src/pack/types.ts`), which gives each ability in the official wording (reworded by hand only where a ruling changed it: `WORDINGS` in `scripts/clocktower-pack.ts`; the formal almanac's spelt-out wording is `Character.formal`, for the assistant only), says what each ability does, which abilities are triggers
(`Character.trigger`, `nightEntry`) and carries the rules as text (`Rulepack.theory`) for the
assistant to rule from; the engine reads `nightEntry` only (`engine/sheet.ts`, the night's entries). A pack may also give each
ability as parts in a closed vocabulary (`src/pack/ability.ts`: when a part comes up, what is chosen,
what follows; `Character.parts`, `Rulepack.wins`); Clocktower's are `scripts/clocktower-abilities.ts`,
and a part outside the vocabulary is dropped whole on import. The engine runs parts inside a step
(`engine/step.ts`: rounds judged on a copy, applied together and settled, until the state is at rest,
where standing clauses are read and owed grants made; `engine/interp.ts` reads the vocabulary), from a `run`,
`nominate`, `vote`, `execute` or `kill` mutation. A trigger is resolved in the tick of its event (theory P11): nothing waits for a place on the sheet, and the older `followUp` step is refused. Kills are attempts resolved together at the end of a
round (protection, a death spared, an ability answering); the day is read off the record (`engine/day.ts`), and a
line of the record keeps how its players were, which is what a look back reads. A Storyteller's choice inside a
step (a selection, how a player registers, which ability answers) comes in with the mutation (`answers`) or is left
open in `World.asked`; one a trigger needs halts the game while it is open (`Ask.halts`, `haltOf`: every further step is refused until the step is given again with it). An ability may be compound (`Character.delegates`, theory A13): a delegate is an instance of its own (`Instance.delegate`), made only if its ability works when made and not stopped by its holder's droison, which places the reminders a later clause reads, so ask `partsOf` for an instance's parts and never `Character.parts`. An ability may be held by the Storyteller, who is no player (`STORYTELLER` as `Instance.holder`, theory A14: never dead, never droisoned; a character of a type marked `PackType.storyteller`, Clocktower's Fabled and Loric, is put on the table by a `hold` mutation and off it by `release`), so never read `x.holder` as a player without asking. A jinx is the Storyteller's rule (`Rulepack.jinxes`, theory J; Clocktower's are `JINXES`): its `parts` are an instance of its own (`Instance.jinx`) made once both characters have been in play, in force whether or not either ability works and with no Djinn, and its `alters` are laid over the parts of the abilities it names, inside `partsOf`. What players are told stays notes, and madness is run by hand. The panels, the palette and
the assistant offer the same steps through `engine/offer.ts` (`offersOf`, with `Offer.barred` saying why one is shut; `nextOf` for what the night asks for next; `sharersOf` and `runOf` for one place as one step), a step the rules refuse never enters the tree (`store.play` leaves the scenario as it was and keeps the reason in `store.refusal`), and the jinxes in force are the script's (`onScript` in `src/pack/script.ts`, which the store plays a scenario with); an ability keeps its older `actions` only where it has
no part to run by hand. No pack
is compiled in: a new browser is asked for one. Clocktower with the formal model and the community
playtest icons is built into the git-ignored `public/packs/` on every build (`scripts/build-packs.ts`,
from the pack the grimoire's build leaves in its own `public/packs/`, read as a file; the formal almanac
and the rules as text come from `docs/causal/`), and with the official art
only by `bun run feynmann:pack:clocktower` into the git-ignored `frontend/feynmann/private/`, which must
never be committed or deployed. It is deployed to Cloudflare as the grimoire is, as a Worker of its own (`frontend/feynmann/wrangler.jsonc`): the build there is `bun run feynmann:release`, which runs the kernel, builds, and fails unless `scripts/release-check.ts` finds the whole site in `dist` (a pack built without the almanac has no triggers and is refused), then `bun run feynmann:deploy` (a preview of another branch with `bun run feynmann:version`). Packs are kept in IndexedDB by id and stamped (`Rulepack.revision`), so a
later build of the site's is offered as an update, never applied unasked. A browser keeps any number of
scenarios in folders (`src/scenario.ts`, pure; `ui/Scenarios.tsx`, the first tab of `ui/Library.tsx`, over `frontend/shared/library/`): a
scenario is a name, the id of its rulepack and its tree, script included, and exports as a file that may
carry its rulepack. The tests' two games are `tests/mechanisms.ts` and `tests/clocktower.ts`; the propositions of the formal model
are `tests/propositions.test.ts` and `tests/steps.test.ts`, and an engine change is held to them. A table in a test is a scenario tree, and a test file that takes its `test` from `tests/kernel.ts` files every table it lays: `bun run feynmann:kernel` (`scripts/kernel.ts`) runs them, replays each with the site's pack and writes the git-ignored `public/kernel/Kernel verification.feynmann.json`, one importable folder of Propositions (a proof or a ruling behind each) and Microprops (one mechanism, one outcome, two folders deep), so a new engine test goes in one of those files and never lays a table by hand outside a mutation. Every scenario is lawful play: the engine refuses a step the rules do not allow (`World.refused`: an ability outside its occasion, `untimely`, so nothing but a creation's choice in setup, no "each night\*" on the first night, a call whose waking condition does not hold; a night out of its order: the night has a cursor, `owing` (tonight's calls not yet made, by place), nothing is called past a place still owed or left with one owed (`outOfTurn`, `offClock`, which also holds the phases to their turn), abilities sharing a place are one tick and go in one `run` through its `with` (`apart`), what an ability at the table from the start is told and what a delegate places are calls of the first night at the ability's place (`tellsAtPlace`, `setsAtPlace`), and a trigger's reminder orders nothing; choices its words do not allow or one player chosen twice at a call, `misChosen`; the day's limits, a dead player's second vote among them), `Table` throws on a refused step unless the test shows it with `t.refusal`, and steps the places a test does not speak of as they come (by itself where nothing is asked, else by the habit the test gives with `t.usually`; `t.together` is the calls of one place, `t.before` stops short of one, `t.only` steps nothing on the way), and `scripts/wording.ts` holds each ability's parts to its official words before the archive is written. An ability's timing and whom it may choose therefore go in its parts (`when`, `nights`, `among`, `again`), never in a note. The bot's
image copies only its manifest, as it does the grimoire's. What it has in common with the grimoire is in `frontend/shared/` (see below). A table comes in from the grimoire as a
`checkpoint` mutation (`src/import/grimoire.ts` reads the packed state itself); steps are then
inserted before it and it reports what they have not yet explained. Its assistant (`src/assistant/`)
calls the Anthropic API from the browser with the user's own key, which never leaves the page except
to that API (in memory, or encrypted under a passphrase: `vault.ts`); the build's
Content-Security-Policy in `frontend/feynmann/vite.config.ts` is part of that, so a new origin the page must
reach is added there deliberately. What the model proposes is grafted as a branch, never applied to
the user's line, and is play only: the steps that put a state in by hand (a kill, a revival, a change of character or side, a droison, a table set whole once the game has begun or with anyone dead or off their side) are the user's escape hatches in the Actions window and the palette, kept in the engine and refused to the assistant (`HATCHES` in `assistant/steps.ts`), so do not add one to `STEP_KINDS`.

`frontend/shared/` is a workspace of what the grimoire and Feynmann have in common, and holds
`clocktower/` besides (above). Outside that folder it imports nothing of either site, the bot or
`clocktower/` (ESLint); each site reaches it as `@shared/…`. `frontend/shared/theme/tokens.css`
is the fonts and the light and dark colour tokens. `frontend/shared/sheet/` is the script sheet: reading a
script file, the night order, jinxes (pure, over `SheetPack`, the narrow shape both rulepack formats
satisfy as they are), and `Sheet.tsx` with `sheet.css`, which draw the Characters and night tabs for
both. The grimoire's `pack/script.ts`, `pack/night.ts` and `pack/jinxes.ts` only re-export it. A
change to how a script is read or drawn goes there, once. `frontend/shared/theme/` also holds the theme itself (`theme.ts`, the presets, the themes a browser keeps in
`kept.ts`, `useTheme` in `wear.ts`), the theme editor and its colour picker with `editor.css`;
`frontend/shared/hotkeys/` the bindings and the table of them in Settings with `keys.css`; `frontend/shared/ui/` the
small controls; `frontend/shared/library/` things kept as files are (`library.ts`, pure: folders, order, move, copy,
search, a folder as one file and back; `Files.tsx` with `files.css`, the pane, with Ctrl and Shift selection by mouse and keyboard; `save.ts`, the save
dialogue; `idb.ts`), which the grimoire gives its games and Feynmann its scenarios. Each site's library is that pane in four tabs (`Tabs.tsx`): its own first, then `ScriptsTab`, `PacksTab` and `ThemesTab`, over `shelf.ts` (files with their folders), `scripts.ts` (a kept script) and `kept.ts` (the state each site's library store holds, and the default folders: preset themes, the site's rulepacks and a copy of each script of a rulepack are filed once, tracked in `given`). Keeping house among games, scenarios, scripts, rulepacks and themes happens only there; elsewhere one is chosen from what is kept through `Pick.tsx` (a field that suggests, ranked by `suggest.ts`), and the one in use is tagged Active. `PackGate.tsx` with `gate.css` is the rulepack greeter both sites show, to the word. The grimoire's files of those names only re-export them, and each site gives the
editor its own themes and whatever is its alone (the grimoire a theme's own CSS, which Feynmann does
not apply: its page can hold an API key). The bot's image copies only its manifest.

## Implementation Guidelines

- **Layering**: `engine/` never imports `impl/`; the bottom tier never imports either. A loader
  takes its root as an argument rather than guessing it, because a runtime-assembled path is an
  edge the linter cannot see.
- **Reusable queries/mutations**: Extract shared database operations into `bureaucrat/drizzle/` as
  parameterized helper functions. Views should not contain inline query logic that could be
  reused elsewhere.
- **Complex view structure**: When a view grows beyond a single file, promote it to a folder:
  `views/<name>/<name>.view.ts`, with subinteractions, helpers, renderers, etc. as sibling files.
  Only `*.view.ts` files are loaded. Avoid monolithic view files.
- **Authorization**: Views declare `guards` per action; `'*'` carries only `inGuild` and
  permission checks go on the acting keys so `dismiss` always works. Guard both halves of a
  confirm. Commands are gated centrally by `commandAccess(path)` in
  `impl/discord/guards/command-access.ts`, which has a test that pins the rule. Who holds a
  permission is decided by four archetypes bound to Discord roles in `/admin config`
  (`impl/acl/archetypes.ts`, ADR-006): Managers (and Manage Server holders) everything, Moderators
  `MODERATOR_PERMISSIONS`; Storyteller and Player are gates checked on joining (`mayJoinAs`), which
  a queue's Roles tab can tighten. A Moderator who plays in a game, or has asked to (`recuses`),
  holds no archetype in it: `isStorytellerOf` and `canManageEntry` check the seat first. Managers
  are exempt.
- **Events**: each view family's `events.ts` exports templates (for `subscribesTo` and in-tree
  publishers) and a concrete builder (for publishers outside the tree), with a test asserting they
  agree. Template keys are routes, never domain nouns.
- **Small abstractions**: Extract single-responsibility helpers for common application-level and
  Discord-related patterns (see `engine/discord/reply.ts` as a reference). Reduce cognitive
  complexity in event handlers and interaction callbacks by composing these small utilities.
- **Reusable view components**: When a UI pattern appears in more than one view (or is likely
  to), extract it into `bureaucrat/engine/discord/components/` as a composable component.
  Components return `button`/`row` builders, `interactions` to spread into the view, and any
  helper methods needed for rendering. Higher-level components should compose lower-level ones
  (e.g., `dismissButton` with `confirm: true` composes `confirmButton` internally). Prefer
  composition over monolithic components with many options.
- **Tabbed panes**: a management pane that would branch into child panes is one ephemeral view
  with a `tab` state field built on the `tabs` component, renderers in a sibling folder, tab
  switches ungated and permission guards on the acting keys (see `impl/README.md`). Keep the strip
  at five tabs and each tab inside five action rows; a header that is nothing but its strip may
  `wrap` to two rows (Configuration, alphabetical).
- **Windows**: a persistent tree menu is a stack of public messages in one thread, built on the
  `stack` component and `engine/discord/views/windows.ts`: a header, the window its tab names
  beneath it, deeper if that window is a header too. Windows have no Dismiss; the header closes
  them and the entity's end event detaches the stack (messages stay, controls stripped, as does every
  game view on `Ended`). Creation code calls `openWindow` on the
  root only (see `impl/README.md` and ADR-004). A window that attaches files must not render
  on a broad event like `Changed`, since a V2 edit re-sends every file; it re-renders from its
  own handlers only (see `gscript`). A tab that opens a header may
  `inline` its strip as a second row instead of a second message; the choice is per tab.
- **Queues**: a queue is in threads mode (card in a channel, entry cards in the thread under it)
  or channel mode (card pinned in a channel of its own, entry cards beneath, a thread per entry);
  anything that posts an entry card or an offer goes through `entryHome`/`postEntryCard`
  (`views/queue/cards.ts`). `Queue.locked` stops games starting from it (`slotAvailable`,
  `offerVacancy`). `/queues manage` (`qadmin`) is a Manager's pane over all of them, and a public
  card that has to move is posted again with `moveViewMessage` and its tree resubscribed
  (`engine/discord/views/relocate.ts`), never deleted and respawned.
- **Recruitment**: `/recruit` (or Messaging → Recruit) lets a game's Storytellers ping roles the
  server would not let them ping themselves, while the game takes signups, once per cooldown
  (`games/recruitment/`). The server's roles and cooldown are in `/admin config` (Recruitment); a
  queue's Roles tab and Resources stepper replace either outright (`recruitmentFor`). The slot is
  claimed atomically on `Game.recruitedAt` before posting and returned if the post fails. Only those
  roles ring; Announce and Broadcast ring members and the game's roles, never `@everyone`, since the
  bot needs Mention All Roles for recruitment.
- **Withdrawing**: `/game withdraw` forfeits a game (`games/withdraw.ts`): it ends through
  `endGame` with no result and `Game.withdrawnAt` set, which keeps it out of the rankings, the
  message stats and the automatic offsite copy, and unless told not to it goes back into its queue
  as an entry at `Queue.bounceback` (null is the back), rebuilt from the game as `claimEntry` in
  reverse. Anything that counts games must leave out a row with `withdrawnAt`.
- **Presets**: a preset (`games/presets.ts`, pure) is a named set of whisper and hydra settings, and
  every preset writes the same columns so one replaces another whole. Their names and descriptions,
  and those of the kinds they are grouped under, are the maps in `strings/presets.ts`; a key added
  there will not compile until `PRESETS` gives it settings and `GROUPS` a kind. One is applied only
  before Start (`applyPreset`): from a queue entry's Preset tab on claim, `/game new preset:`, or
  Presets… on the Configuration header (`gpresets`). `GameSettings.preset` is a label only
  (`presetOf` says whether the settings have since moved); never branch on it.
- **Signup modes**: each role of a game is open, by applications or closed
  (`games/signup-modes.ts`, three `GameSettings` columns set from the Applications window; a
  Storyteller is never open). `/signups signup` goes through `signUp`, which reads the mode; a
  claimed entry's single mode seeds all three.
- **Backpacking**: a Backpacker is a fourth role (`games/backpack.ts`): a spectator who reads what
  one Player reads. A `Follow` row ties them to that Player; `joinThreads` and `leaveThreads` carry
  a Player's followers along, which is the only way a new whisper reaches them. They may write in
  that Player's ST thread and are on their honour everywhere else: nothing enforces it, because a
  thread takes its permissions from the channel and Discord cannot open one and shut the rest.
  The request is a signup naming
  its host by member (`Signup.follows`), so it can be made while the host has only asked to play,
  or on a queue entry (`QueueEntrySignup.follows`, turned into a request on claim). The host
  agrees on the `gbackpack` card first, then a Storyteller accepts once the host is a Player. A
  Backpacker is never treated as a Kibitzer for sight: check the role by name, not `!== 'Player'`.
  Promotion to Kibitzer is one way. Their words live in `S.proxies`, with the rest of the proxied
  ways of taking part to come.
- **Hydras**: several members (heads) may share one seat (`games/hydra/`, ADR-007). `Seating.player`
  is the lead and the rest are `SeatHead` rows; all are Players. Whoever acts for a seat is resolved
  through `principalOf` / `getPrincipalByMember`, never `getParticipantByMember`, so whispers, votes
  and nominations stay on the lead and any head may act. `joinThreads` carries a lead's heads as it
  does Backpackers. The lead changes by two rows trading members (`swapLead`), so never keep a
  Participant id → member mapping across one. A seat is named with `who` / `seatName`
  (`seating/render.ts`) or `participantCalled` (`hydra/names.ts`), and a `namer` is fed
  `seatMembers(rows)` so every head has a name. Formation is a Storyteller's: the Heads pane of a
  seat (`gseatheads`) and `/hydra`. Count seats for the table, participants for results. `GameSettings.hydraAuthority`
  `lead` leaves acting for the seat (nominating, voting, making or answering whispers) to its lead
  alone: an acting site asks `barredHead` beside the principal, a reading one does not. Three game settings (Seating config,
  read through `hydraModes`) say how hydras appear. Voice `conjoined` speaks for a hydra by webhook
  (`hydra/relay.ts` `speakAs`, a `ProxiedMessage` row first so nothing is said twice); relay
  `in-place` replaces what a head types in a game thread, `den` deletes nothing, and in both `/say`
  or a reply to a prompt in the hydra's den (a custom emoji the server lacks is said as the application's copy of it, made on the spot: `withBorrowedEmoji` in `hydra/borrowed-emoji.ts`) (`Mouthpiece`, `ghydrasay`; the den is a `den` thread of
  the heads alone, apart from their ST thread, which is for talk and never relayed) is copied to a picked
  destination. Splits `hidden` forces conjoined and den, and the bot then never tells the town who is
  in a hydra: draw seats through `masker` (`views/games/hydra/mask.ts`) or `hydrasOf(...).show`
  wherever the town reads, never ping a head from a public message (`tellHydras` says it in the
  den), and never put a hydra's lead in a whisper thread: it gets a booth
  (`whispers/booths.ts`), relayed both ways by `hydra/listen.ts`. A head's reaction there is masked
  too (`hydra/reactions.ts`, which needs the Guild Message Reactions intent), and each emoji held is also the bot's own reaction
  on the message, there to be pressed by a head who may not use it; `!:name:` in what a seat says is an emoji by name (`withCalledEmoji`). `hydraTown` gives the
  town the same shape (`hydra/town.ts`: a `town` thread and a booth a hydra); ask `townChannelOf`
  where the town is spoken to, never `game.channel`. With splits hidden every held seat is a hydra of
  at least one (`speaksAsSeat`), so ask that, or `hydraOf`, never `heads.length`. `!12` and `!st` in
  relayed text are pings (`withPings`, `tellPinged`). The feed reads a bare `!12` as a ping too, and a relayed
  one from `ProxiedMessage.pings`, so either addresses a bot seat (`feed/tidy.ts`, `present.ts`). Hydra settings live in Configuration → Hydras
  (`ghydraconfig`).
- **Post caps**: a game may cap each seat's public messages per phase (`games/caps/`, Configuration →
  Caps, `gcaps`): `GameSettings.postCapMode` (`off`, `soft`, `hard`) and `postCap`, one number that a day
  and a night are each held to, null for none. The count is `SeatPosts`, per seat and `GamePhase`, never per member, so a
  hydra shares one and stepping a phase back drops its counts. Only two places count, and both go
  through `claimPost`: `capTyped` for what a seated member types (after the relay, which it defers to
  by asking `relayDecision`), and `speakAs` for everything the bot says for a seat (hydras, booths,
  `/say`, bot seats), so a new way of holding or voicing a seat is capped by speaking through one of
  them, not by a rule of its own. What counts as public is `countedPlace` (`caps/rules.ts`, pure: the
  game channel, `public` and `town` threads, an unmanaged public thread). A hard cap is the counting
  statement's own predicate (`countPost`), so two messages cannot share the last place; `speakAs`
  answers `capped` and gives the place back if the send fails. A seat is told in its ST thread
  (`caps/notices.ts`, one notice at a time, the new replacing the last): soft posts `gcapwarning`,
  whose Snooze sets `SeatPosts.quietUntil`. `/caps` reads it back (`caps/read.ts`). A message taken
  back is not uncounted.
- **Bot seats**: a seat may be played by a program with no Discord account (ADR-008; the protocol,
  and which of it is built, is `docs/interactions/bot-interface.md`). A Manager registers a `Bot`
  in `/admin config` (Bots), whose token is shown once and stored as a hash
  (`impl/bots/tokens.ts`); a Storyteller adds it as a Player from Signups → Members, and a bot never
  applies. It is an ordinary `Participant` whose `member` is a synthetic id below 2^22: ask
  `isVirtual` (`utilities/virtual.ts`) before a member id goes to Discord (a fetch, a thread add, a
  role, an overwrite, a ping), keep the row, and write the bot by name (`namer`, `mentions`,
  `displayNames`), never as `<@id>`. Those mark it 🤖; behind the hydra mask a bot's seat is marked
  only if `GameSettings.botsShown`, so draw the town's rows through `maskFor(settings)` or
  `townMask(gameId)` (`views/games/hydra/mask.ts`), not a bare `masker(show)`. A game with a bot in it has a feed (`games/feed/`, `FeedEvent`):
  what is typed is recorded by the message handlers after the relay has run, and game events are
  derived by `reconcile`, which compares the record with what the bots were last told (`FeedMark`)
  whenever a label of the game is raised (`tapContexts`). So a change a bot should hear of must
  raise a label and be something `marks.ts` watches; nothing calls the feed directly. Who reads a
  row is decided at read time (`reader.ts`: the game channel, public threads, the seat's own thread
  rows, never a booth), and the author of relayed text is its seat, never `ProxiedMessage.author`
  (`present.ts`). The interface is `Bun.serve` in the bot's process (`impl/api/`, router and
  long-poll waiters in `engine/api/`), on only when `API_PORT` is set and published nowhere; a
  route is a function from `Request` to `Response`, so tests call the router and open no socket.
  A bot acts through the functions a person's press reaches (`feed/speak.ts` over `speakAs`,
  `nominate`, `castVote` and `argue` in `nominations/ballot.ts`, the whisper functions; its name and its own
  picture, `Bot.avatar` set by `PUT /v1/bot/avatar`, go out where `voiceOf` and `ownFace` in
  `feed/rules.ts` say), and `:name:` in what it says is written out by `feed/emoji.ts`, which also copies
  a foreign custom emoji seen in a game with a feed into the application's set through
  `hydra/borrowed-emoji.ts` (`BorrowedEmoji.name` is what a bot writes it by), so a rule
  added for one binds the other; a route only checks shape and turns a typed refusal into a code.
- **Topics**: commentary on a game that has ended (`games/topics/`, `Topic`, `Annotation`,
  `AnnotationCitation`). `/topics new brief:` works in an ended game's channel, in a copy of one
  off-server, or in a thread of either (`archivedGameAt`); it opens a public thread there with the
  topic's card (`topic` view) as its first message, where anyone sets the scope (kind, when, what
  it covers; left null where unsaid, for whoever reads the record to fill in). Talk in the thread
  is not kept. An annotation is a message there that begins `@Bureaucrat annotate` (`annotationOf`
  in `rules.ts`, pure): it cites the forward it replies to, the forwards its author sent in just
  before it, and any message links in it; a reply to another annotation is a part of that one
  (`partOf`). Add to Topic, the bot's one message context menu (`menus/`, `registry/menus.ts`,
  published with the slash commands), does the same from any message of the game. A citation
  keeps both the message pointed at and the message of the game it stands for (`originalOf`: in a
  copy, through `ExportMessage.copiedTo`). Edits and deletions follow through the message
  handlers; a deleted annotation keeps its row. A topic's thread is not part of its game: the
  offsite reader leaves it out (`listTopicThreads`). The bot only records; `librarian/` reads the
  tables from a pull. `/topics manage` (a Manager's, `topicsconfig`) keeps opening a topic, setting its
  scope and annotating to `GuildSettings.annotatorRoles`, per server, so the archive server has its
  own list; none set, anyone who can see the archive may (`annotates`, `mayAnnotate`).
- **Membership**: game members are `Participant` rows and signups are pending requests, nothing
  more (ADR-005). `/kibitz add|remove` and `/player add|remove` are a Storyteller's shortcuts to
  `addMember`/`removeMember`. Every thread join or leave goes through `games/membership.ts`, which does the
  Discord call and records the row together; never call `thread.members.add` directly. A game's
  tracked Discord roles (`games/roles.ts`, one per logical role) follow the Participant rows:
  grant on arrival, revoke on departure, delete at the end. They carry no guild permissions, only
  overwrites on the game channel (`grantChannelOverwrites`): the Kibitzers get Manage Threads,
  which is how Discord lets a role see every private thread (they are also joined to every ST
  thread, at Start and on arrival, so those sit in their thread list; not where hydra splits are hidden,
  `threadKindsForRole(role, blind)`), and the Storytellers get Manage
  Threads and Pin Messages. While a game that hides its hydra splits runs (`townClosed`), the Players role is
  denied Send Messages, Create Public Threads and Create Private Threads there and allowed Send Messages in
  Threads (`syncPlayersOverwrite`, called at Start and from Configuration → Hydras), so nobody can flood
  the channel faster than what they type is deleted. Startup re-applies them to every running game. A member's own overwrite on the game channel
  has three reasons: an open synchronous whisper or being a head of a hydra that speaks from its den
  (`mutedInTown`; both no Send Messages, Send Messages in Threads allowed)
  and being a Moderator (not a Manager) who plays (no Manage Threads, no Pin Messages). Only
  `syncMemberOverwrite` (`games/member-overwrite.ts`) writes or removes it, from both at once; joins,
  departures, substitutions, whisper transitions, the game's end, startup, a change of the
  Moderator or Manager roles in `/admin config`, a member's roles changing in Discord
  (`onGuildMemberUpdate`, which needs the privileged Server Members intent) and a role's
  permissions changing (`onGuildRoleUpdate`) all go through it.
- **Phases**: a phase change runs in the background under a per-game claim (`games/phase-move/`),
  which the Phases window shows as busy until it is released. Whispers are _settled_ from where
  the game stands, never from the move that got it there (`plan.ts` decides, `settle.ts` applies,
  retries and counts what failed), so settling again is safe: startup does it for every running
  game, and the window's Finish button after a move that fell short. Anything a phase should do
  to Discord belongs in the settle, not in the window's handler.
- **Errors**: a caught error that is not simply handled is recorded in `ErrorEvent` through
  `impl/discord/errors/record.ts`: `fault(operation, outcome, error)` in a `catch`, or
  `.catch(swallow(operation, outcome, fallback))` where a silent `.catch(() => null)` would have gone.
  `outcome` is what it cost (`failed`; `degraded`: something missing from the result; `ignored`: a
  fallback covered it; `aborted`: the job stopped there instead). A transient error (the network, a
  rate limit, a 5xx, the database out of reach: `isTransient` in `errors/classify.ts`) is never a
  reason to leave something out: `swallow` with a losing fallback, and `abortIfTransient` at the top of
  an explicit catch, throw it on so the job stops with nothing skipped and a retry carries on. A
  background job runs inside `faultScope({ area, game, export })` so every fault beneath it is filed
  under that. The classifier normalises routes, scrubs webhook tokens and unwraps query wrappers
  (whose messages quote parameters). The offsite engine is instrumented so far; `docs/queries/archival/errors/`
  read it back.
- **Strings**: the framework's own words live in `strings/common.ts` and every refusal in
  `strings/errors.ts`. View and command text is still inline and migrates opportunistically.

## Testing

Use `bun test` to run tests. Tests live under `bureaucrat/tests/`, mirroring the source tree, and
must not reach a socket: keep decision modules (`acl/archetypes.ts`, `guards/scope.ts`,
`guards/command-access.ts`) import-free or mocked so they can be tested exhaustively.

```ts
import { test, expect } from 'bun:test';

test('example', () => {
  expect(1).toBe(1);
});
```
