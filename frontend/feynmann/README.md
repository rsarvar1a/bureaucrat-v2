# Feynmann

A scenario editor for the formal model of abilities in `docs/causal/`: put players and characters on a
timeline, change the state one step at a time, and see which abilities function, which are held
down, and why.

It is a static React + Vite app with no server. `bun run feynmann:dev` serves it on port 5183.

## What it does

- **Timeline.** One column per state, left to right, headed by its clock label (setup, night 2, dusk 2)
  and the mutation that produced it. One lane per player, ability instance and field. Arrows show a
  field droisoning its target, the source of a field, and what holds an ability down. They are drawn
  for what is selected only (`src/engine/arrows.ts`, pure): a player's are those that begin or end at
  the player, their abilities or the fields those are the source of; an ability's at it or its
  fields; a field's at it. Away from the cursor's state they are faint. The button beside Condense
  draws every arrow, and the choice is kept (`feynmann.arrows`).
- **Mutations.** Everything in the left panel is one mutation and makes one new column: add a player,
  kill, revive, change character or alignment, swap seats, a player leaving, droison by hand, end a
  field, advance the clock, and whatever actions the rulepack gives a character's ability. The ones
  that put a death, a revival, a change of character or side, or a droison in with nothing in play
  behind it are the user's escape hatches: they stay in the Actions window and the palette, and the
  assistant has none of them (below).
- **Game tree.** Undo and redo move along the line (Ctrl+Z, Ctrl+Shift+Z, ← →). Doing something
  different at an earlier state starts a variation; ↑ ↓ or the ‹ › on a column switch between
  them. The Variations panel shows the tree as a directory of decisions (`outline` in
  `engine/tree.ts`): states that follow with nothing to choose run straight down under their step
  numbers, and where one has several ways on, each way is a folder beneath it (`4a`, `4b`), nested one
  deeper per decision and shut or opened by its caret. The line above it is the path of decisions to
  the cursor. The pencil on a state puts a note on it (`Node.tag`), which names the variation it
  begins there and in the path. The tree is the whole of a scenario, notes included (see Scenarios).
- **Rulepacks.** The characters, their ability text, almanac, pictures and what their abilities do are
  a rulepack (`src/pack/types.ts`), one JSON file kept in IndexedDB under its id. The format is
  Feynmann's own, not the grimoire's. No pack is compiled in: a new browser is asked for one (see
  Rulepacks below). The site carries Clocktower with the formal model and the community playtest
  icons; `bun run feynmann:pack:clocktower` builds the same pack with the official art into the
  git-ignored `frontend/feynmann/private/`, which must never be committed or deployed.
  A pack may also say which abilities are triggers (`Character.trigger`: what it fires on, and
  `nightEntry`: its place on the night sheet is a reminder, where nothing happens), and carry the rules themselves as text (`Rulepack.theory`: rulings, triggers, theory,
  lemmas, what is not yet settled). The Clocktower builder takes both from `docs/causal/`. The engine
  reads `nightEntry` for the night as its sheet steps it (`src/engine/sheet.ts`) and the rules not at
  all: what a trigger does is in its parts. The State panel shows the first and the assistant rules
  from both.
  A pack may give each ability as parts (`Character.parts`) and say how the game ends
  (`Rulepack.wins`), in the closed vocabulary of `src/pack/ability.ts`: when a part comes up (its
  creation, a call at night or by day, a trigger on an event, a standing clause, standing fields, a
  permission of the Storyteller's), what is chosen, a condition, and effects. It is data, never code,
  and a part that says something outside the vocabulary is dropped whole when the file is read.
  Clocktower's are written in `scripts/clocktower-abilities.ts`. The engine runs parts inside a step
  (`src/engine/step.ts`): a `run` mutation runs one part of an instance with its choices (each turn of
  a part taken several times at one call is judged when it is taken), and a `kill` put in by hand is a
  death nothing stops. A step goes in rounds: a copy of the state is taken, what the round's events
  set off is judged on the copy, everything is applied together and the fields settled, and what that
  set off is the next round. When nothing more is set off the state is at rest, and only there are
  standing clauses read and grants that are owed made. Standing parts keep their fields up to date at
  every settling, and whatever is no longer instantiated is gone for good (a removal takes what was
  bound to the abilities it removes, and a grant is then owed again, selected anew).
  - **Kills** are attempts, resolved together at the end of their round: protection stops one, a
    permission lets the Storyteller spare, and an ability may answer instead (the player does not
    die, lives and registers as dead, or another is to die). Every one that ends in no death is
    recorded as survived.
  - **The day** is kept in the record and read from it (`src/engine/day.ts`): `nominate`, `vote`
    (which closes the nomination with its tally against the threshold) and `execute` are mutations,
    an execution is recorded whether or not it kills, there is one a day, and what a nomination or an
    execution sets off is part of its step. An execution an ability makes, and a nomination one gives
    after the day's, sit beside it.
  - **Registration.** A part that reads a player who may register otherwise asks the Storyteller,
    once per reader. A line of the record keeps how those in it were when it was written, and a look
    back reads that and not the players as they are now.
  - **Beliefs and grants** are parts too: the selection a creation leaves to the Storyteller follows
    its choices, and a believed ability is a pretence that presents and never functions.
  - **A trigger is resolved in the tick of its event** (theory P11, R78): nothing of it waits for a
    place on the sheet. The choice it needs (whom the Barber's death has the Demon swap) comes with
    the step that sets it off; left out, the step is unfinished (`Ask.halts`) and every further step
    is refused until it is given (`haltOf`). A `followUp` step in an older scenario is refused.
  - **Compound abilities.** An ability may have delegates (`Character.delegates`, theory A13;
    Clocktower's are `DELEGATES` beside its parts): each an ability of its own, with its own parts,
    that the holder also has. One is made where the step that made its ability comes to rest, and
    only if the ability works there (an ability made at setup is judged as the game begins); it
    lasts as long as the ability does and its holder's droison does not stop it. So the reminder it
    places goes by how the ability was when made, and what the holder is told by how it is at its
    place on the sheet: a Grandmother poisoned on the first night still has her grandchild marked,
    and a drunk player made a Grandmother never has one. A delegate is an `Instance` with
    `delegate` set, listed beside its ability (in the Actions window, on tonight's sheet, to the
    assistant); its marks and the ability's are read by the parts of either (`marked`), and a mark
    may note a character (`notes`, read with `noted`: what the Pixie was told). A delegate is for a
    reminder the Storyteller places, not for a choice the holder makes: that is judged where it is
    made (a poisoned Widow poisons nobody), and a creation part with a choice is owed from the step
    that made the instance, setup included (the Lleech's host), leaving the sheet once it is made.
  - **What the Storyteller holds.** A character of a type the pack marks `storyteller` (Clocktower's
    Fabled and Loric) is no player's: adding one puts its ability on the table with the Storyteller
    as its holder (`hold`, and `release` to put it away; `STORYTELLER` in `engine/types.ts`, theory
    A14). Such an instance is never a husk and never suspended, counts the game's days, and its
    parts are run like any other's from the Storyteller section of the Actions window, the palette
    and the assistant (`player: "Storyteller"`). An effect may give the Storyteller an ability too
    (`gain` with `by: 'storyteller'`: the Plague Doctor's gift, the Summoner's ability by a jinx).
  - **Jinxes.** A jinx is a rule the Storyteller holds (`Rulepack.jinxes`, theory section 19;
    Clocktower's are `JINXES` beside its parts), so it is in force whether or not either ability
    works and with no Djinn on the table. Its `parts` are an instance of its own (`Instance.jinx`),
    made once both its characters have been in play and drawn as a lane of the Storyteller's; its
    `alters` are laid over the parts of the abilities it names, inside `partsOf`: a part does nothing
    while a condition holds, gives other effects where one does (`instead`), is replaced, is added
    (once, however many jinxes give it) or is dropped. A jinx's words stay with its
    characters (`Character.jinxes`), and one with neither parts nor alterations is words only. A
    jinx outside the vocabulary is dropped whole when the file is read.
  - **Choices.** A choice of the Storyteller's inside a step (whom a dying Sweetheart makes drunk, how a Spy
    registers to the Virgin, which of two abilities answers a kill) comes with the mutation as
    `answers`; one not given is left open in `World.asked`, where a selection waits and a numbered
    alternative takes its first. Madness is not judged: a part that turns on it is run by hand. The
    Actions window, the palette and the assistant all offer the same steps (`src/engine/offer.ts`:
    `offersOf` for what is run by hand, a first-night telling included; `nextOf` for what the
    night asks for next; `sharersOf` and `runOf` for the calls of one place as the one step they are;
    `questionsOf` for a choice the last step turned on), and an ability keeps its older `actions` only where it has no part to
    run by hand (`legacyOf`).

## Structure

```
src/engine/      pure, no React: types, derive (A2 to A6), settle (A9, A10), step and interp (E2, parts), day (D0 to D9),
                 sheet (the night's entries), record, offer, mutate, tree
src/pack/        the rulepack format, its reader, the vocabulary of abilities
src/scenario.ts  a scenario as something kept, and as a file (pure)
src/packs.ts     the rulepacks kept in IndexedDB, and the ones the site carries
src/store.ts     the scenarios and their folders, the open one's tree, the rulepacks, the selection
src/library/     the library's own store (kept scripts, folders of packs and themes) and its defaults
src/ui/          Timeline, Actions, Inspector, Variations, Library (Scenarios and the other tabs), Rulepacks
scripts/         the Clocktower pack: its abilities as parts, and the two builds of it
tests/           the engine against the propositions of docs/causal (`propositions.test.ts` for 1 to 46,
                 `steps.test.ts` for 47 to 53; a `todo` is the part of a claim that is a telling), the rules no
                 proposition turns on (`rules.test.ts`), every encoded ability carried through a game
                 (`every.test.ts`) and held to the instance axioms (`functioning.test.ts`), the later characters
                 held to what they do (`characters.test.ts`), what the Storyteller holds (`storyteller.test.ts`)
                 and the jinxes (`jinxes.test.ts`); these take their `test` from `kernel.ts` (see Kernel
                 verification); `mechanisms.ts` and `clocktower.ts` are the two games the tests are played with
```

The engine is a function from a world and a mutation to a world. A node of the tree holds only its
mutation; the world at a node is replayed from the root and remembered.

## Library

Everything this browser keeps for Feynmann is in one pane (`M`, Library on the toolbar; `ui/Library.tsx`),
a tab for each kind: Scenarios, Scripts, Rulepacks and Themes. Each tab is the same pane of files and
folders the grimoire keeps its games in (`frontend/shared/library/Files.tsx`), and the grimoire's
library has the same four tabs. Keeping house (new, rename, folders, order, import, export, delete)
happens here and nowhere else; elsewhere a thing is only chosen from what is kept.

- **Choosing several.** A press chooses one, Ctrl adds or takes away one, Shift chooses from the
  last one pressed to this one, Ctrl with Shift adds that stretch. The arrows, Home and End do the
  same from the keyboard (with Shift they stretch, with Ctrl they move without choosing and Space
  toggles); Ctrl+A is everything. What is chosen is cut, copied, deleted, exported as one file or
  dragged into a folder together.
- **Scripts** are the script tool's JSON under a name (`shared/library/scripts.ts`), kept in
  `localStorage` with the rest of the library's own state (`feynmann.library`, `src/library/store.ts`
  over `shared/library/kept.ts`). A scenario takes a copy of the script it is on, so a kept script is
  never needed to open one. A script loaded in the Script panel is kept too, and a scenario that came
  with one the library lacks offers Keep beside it.
- **Rulepacks** are the packs in IndexedDB, with their folders kept beside them; what the site
  carries and is not yet here is offered above the list (Add, Update, Replace with this).
- **Themes** are the themes in the settings, with their folders beside them. Edit opens the theme
  editor in the tab; Settings only chooses which is in use.
- **Defaults.** What the site hands a browser is filed once (`src/library/defaults.ts`,
  `LibraryState.given`): the preset themes in _Default themes_, the rulepack the site carries in
  _Default rulepacks_, and a copy of each script of every rulepack kept in _Default scripts_. They
  are folders like any other: what is moved out or thrown away is not handed back, though the site's rulepack
  removed and added again is filed there again. A faithful copy
  of a pack's own script is that script when used (`editionOf`), and the Script panel lists a pack's
  own scripts from the pack, never from the copies.
- **Choosing elsewhere** is a field to type in that suggests from the library
  (`shared/library/Pick.tsx`, ranking in `suggest.ts`): the script in the Script panel, the theme in
  Settings.
- **Active** is what every tab calls the one in use: the open scenario, the script it is on, the
  rulepack it is played with, the theme.

## Scenarios

A browser keeps any number of scenarios, in folders, as the grimoire keeps its games: the same pure
library and the same pane (`frontend/shared/library/`: `library.ts`, `Files.tsx`, `files.css`,
`save.ts`), given Feynmann's words and files by `ui/Scenarios.tsx`, the library's first tab. New, rename, folders within
folders, drag to move or to order, cut, copy and paste, sort, search, delete.

- **A scenario** (`src/scenario.ts`) is a name, two dates, the id of the rulepack it is played with
  and its tree: every variation, the cursor, the notes, the Storyteller's choices inside steps, and
  the script it is on (`Tree.script`; a loaded script file is kept whole, so it needs nothing else).
  The one that is open is named beside Library on the toolbar. Scenarios and their `Library` are
  kept in `localStorage` (`feynmann.scenarios`).
- **Files.** A scenario exports as itself (`feynmann.scenario`), a folder or a selection as one
  `feynmann.folder` file with everything beneath it; an import reads either, or a list of either, and
  gives a new id to one already here. Every export goes through `saveFile`, which asks where.
  `reviveScenario` and `reviveTree` check what comes in; a file from before scenarios had names (a
  tree and a pack id) is still read.
- **With rulepack.** One checkbox beside Export puts the rulepacks the exported scenarios are played
  with into the file (`packs`), so it opens in a browser that has none. On import a carried pack is
  kept only if no pack of its id is here already.
- **A new scenario** is of the rulepack and on the script the open one is. Playing a scenario that
  already has steps with another rulepack opens a new scenario instead: steps mean nothing in another
  game.

## Rulepacks

The library's Rulepacks tab lists the packs this browser keeps and the ones the site carries, and
reads one from a file. A pack is kept whole in IndexedDB under its id (`src/packs.ts`), with a short
list of them in `localStorage` (`feynmann.packs`), so a pack of the same id takes the place of the
one kept. While the open scenario has no pack, or names one that is not here, the table gives way to
the rulepack greeter (`NoPack` in `ui/Rulepacks.tsx`), which is the grimoire's own, to the word
(`frontend/shared/library/PackGate.tsx` with `gate.css`): the packs kept, the site's to add, a file
of one's own, and the way to the library. The scenario is untouched and opens as it was once the
pack is added. Deleting the pack the open scenario is played with brings the greeter up at
once. A pack the list names that storage turns out not to hold (`askPack`) is struck from the list
when it is read, so it is offered to be added again and is never a row that does nothing.

- **What the site carries** is built into the git-ignored `public/packs/` before `dev` and `build`
  (`bun run feynmann:packs`, `scripts/build-packs.ts`), with `index.json` listing them; a pack is
  fetched only when chosen. There is one: Clocktower with the formal model and the community playtest
  icons, made by `scripts/clocktower-pack.ts` from the pack the grimoire's own build leaves in its
  `public/packs/` (read as a file; nothing of the grimoire's is imported) with
  `scripts/clocktower-abilities.ts` laid over it.
- **A character's text** (`Character.ability`, what a person is shown) is the official wording, from
  the grimoire's pack. Where a ruling changed what an ability says it is reworded by hand, as little
  as will do, in `WORDINGS` of `scripts/clocktower-pack.ts`, with the ruling named. The formal
  almanac's spelt-out wording goes along as `Character.formal`: the assistant is given it beside the
  text when it looks a character up, and nothing on the page shows it.
- **The formal almanac and the rules as text** come from `docs/causal/`, and with them which
  abilities are triggers. A pack built where they could not be read plays differently, and the
  release refuses it: see Deploying.
- **Builds are stamped** (`Rulepack.revision`, a hash of the pack). When the site's stamp for the
  printing a browser keeps differs, the toolbar says Rulepack update and the list offers Update;
  nothing is replaced unasked, since scenarios are worked out again with the new pack.
- **The official art** is the same pack under the same id, built by `bun run
feynmann:pack:clocktower` into `frontend/feynmann/private/` and imported by hand. It is another
  printing (`variant`), so the site's is never offered as an update to it.

## Kernel verification

`bun run feynmann:kernel` writes `public/kernel/Kernel verification.feynmann.json` (git-ignored, like the
packs): one folder of scenarios that the library's Import reads like any other, made of the engine's own
tests. A table in a test (`Table` in `tests/clocktower.ts`) is a scenario: each step is a move in a tree of
mutations and its world is the tree's, replayed, so what a test holds a table to is what the app shows of
the same scenario. A test file takes its `test` from `tests/kernel.ts` (`props(file, ...folder)`), which
files every table a passing test lays; `test.section(...)` names the folder beneath for the tests that
follow and `test.at(...)` files them somewhere else.

- **Propositions** are the cases with a proof or a ruling behind them: the 53 propositions of the formal
  model in their sections, the reminders and delegates (R64 to R68), the Storyteller and jinxes (R62,
  R69 to R71), and lawful play (R72, R73: `tests/lawful.test.ts`).
- **Microprops** are small: one mechanism held to one outcome, two folders deep (Jinxes / Leviathan and
  Riot, Characters / Minions, Functioning / Townsfolk, and so on). `Functioning` holds every character to
  the instance axioms (working, poisoned until dusk, dead); `Every character` carries each through three
  nights and two days.

Every scenario is lawful play. The engine refuses a step the rules do not allow, with nothing of it done
and the reason kept as `World.refused`: an ability outside its occasion (`untimely` in `engine/step.ts`:
"each night\*" on the first night, twice in a night, anything but a creation's choice while the table is
laid, a dead player's, a call whose waking condition does not hold, as a Zombuul's after a death that
day), a night taken out of its order (the night has a cursor, `owing`: tonight's calls not yet made, by
place; `outOfTurn` refuses a call while a place before it is owed or once one after it has been called,
`apart` refuses one of two abilities that share a place without the other, since they are one tick and
go in one `run` through its `with`, and `offClock` refuses to leave a night with anything owed, a phase
out of turn, or the clock moving while an ability owes the choice of its making; what an ability at the
table from the start is told, `tellsAtPlace`, and what a delegate places, `setsAtPlace`, are calls of
the first night at the ability's place; a trigger's reminder orders nothing), a step after one whose
choice is still open (`haltOf`), choices its
words do not allow (`misChosen`: outside `among` or `from`, one left
out, a player chosen twice at one call unless the choice says `again`), and the day's own limits, a vote
from a dead player with none left among them. The night's order is the pack's (`Rulepack.night`); the
tests' pack carries the official one (`tests/night-order.ts`, which the script holds to the built pack). `Table`
throws on a refused step, so a test cannot be built on one; a test that shows the engine refusing says so
with `t.refusal(() => …)`, and those are the only refused steps in the archive. Since no place is passed
over, `Table` steps the places a test does not speak of as they come: one that asks nothing by itself,
one that chooses by the habit the test gave it (`t.usually(name, part, choices | 'first')`); `t.together`
is the calls of one place, `t.before` stops short of a place, and `t.only` runs a part with nothing
stepped on the way, to show what the engine makes of it. The offers
(`engine/offer.ts`) say the same to the panels: `Offer.barred` is why a part is not to be run now, and
`roomAt` is what one place may be of with the others as they stand. In the app a step the rules do not
allow never enters the tree: a control for one is shut and says why, the Actions window puts what the
night asks for next at the top of the table (two abilities at one place as one press), the Night order
panel marks it, the clock is offered only where it may go, and if one is asked for all the same
(`store.play`) the scenario is left as it was and the reason shown (`store.refusal`). The jinxes in force
are the script's (theory J2): `onScript` (`src/pack/script.ts`) leaves out those of a pair not both on
the scenario's script, with what they alter in an ability, and the store plays the scenario with that.

Before anything else the script holds each ability's parts to its own words (`scripts/wording.ts`: "each
night" against "each night\*", "once per game", how many players are chosen, alive, dead, not yourself),
and stops at a difference that is not listed there with its reason. It then runs those tests and writes
nothing unless all pass, then replays every
scenario with the pack the site carries and stops if one does not come to the state its test held it to
(`tests/digest.ts`). The file says what it was made from under `about` (the pack's revision, the tests,
the counts). `--gaps` lists the characters at no table and the parts never called outside the
carried-through runs. A new engine test belongs in one of those files, or in a new one named in the
script's `FILES`.

## What the engine does not model yet

What players are told, and so the belief layer: a telling is a note, and the assistant works it out
from the state and the record. Madness is the Storyteller's to judge, so a part that turns on it is run
by hand. Of Clocktower's 131 jinxes 51 are acted on: the rest change only what someone is told, what may be in
play or how someone may register, or are about an ability that is itself a note (`docs/causal/roadmap.md` lists them). Whom a choice may
be of is offered and not enforced. Votes set nothing off, exile is not a step of its own, and the night's order is shown
(`engine/sheet.ts`) and not enforced: steps are taken in whatever order they are given. A lapsing phantom ends at the first night its maker is
functional, which stands in for "the first time it would be called". Where settling finds more than
one consistent arrangement it keeps the nearest to before and offers the others.

## Theme

The fonts and the light and dark colour tokens are `frontend/shared/theme/tokens.css`, which
the grimoire's stylesheet imports too; `src/styles.css` lays Feynmann's own rules over them. A
rulepack type wears one of the theme's tones (`tone`) or a colour of its own. A character's picture
stands beside its name wherever it is named (`ui/Art.tsx`; its initial if the pack has no picture),
and `ui/Picker.tsx` is the select that can show one.

## Importing from the grimoire

"From the grimoire…" reads the line the grimoire's State pane copies (or its JSON, or an exported
game) with `src/import/grimoire.ts`, which knows the few fields it needs and imports nothing. The
grimoire keeps no history, so what comes in is a **checkpoint**: one mutation that brings the table
to what was seen (seats matched by name; character, side, life, order, and a drunk or poisoned
reminder). On an empty table it is the setup. Later, whatever it has to change is its `residual`:
the part of that state nothing before it explains. With "Insert steps here" on, a step goes in
between the cursor and what follows (`insert` in `engine/tree.ts`) instead of starting a variation,
the checkpoint is replayed on top, and its residual shrinks as the steps account for it. This works
because what a step makes is named after its node, not counted from the start.

## Script and night order

Two panels, drawn by the same code as the grimoire's Sheet panel (`frontend/shared/sheet`): Script is the
character sheet of the script the scenario is on, and Night order its first and other nights
(following the clock until one is picked), so the two can sit side by side. A rulepack with no
`night` has no order to show, and the panel says so. A rulepack may carry `scripts`, a `night`
(order and markers), each character's night reminders and jinxes, in the grimoire's shapes. The
script is chosen from the pack's, loaded from a script-tool JSON file, or brought in with a grimoire
state; with none it is every character. It is kept on the tree (`Tree.script`), so it is saved with
the scenario. The sheet marks who holds each ability in the state at the cursor (an ability gained
or granted counts), and pressing a held character selects it.

## Layout

The timeline is the page; everything else is a panel on one of three docks round it (`src/layout/`,
drawn by `ui/Shell.tsx`). A dock can be split into panes, each a card with its panels' names on it.

- **Panes and tabs.** A dock is a tree (`Node` in `layout/model.ts`): a group of panels as tabs, or a
  split of such trees side by side or one above another, as an editor's panes are. Press a name on a
  card to show that panel; `–` folds the one showing away to a tab at its edge of the window, which
  brings it back. Keys `1` to `5`, and the same names on the toolbar, press State, Script, Night
  order, Variations and Assistant wherever they are.
- **Dragging.** Drag a panel by its name onto a pane: over its middle it joins that pane's tabs; near an edge it
  splits the pane on that side (`dropOn`), and the bar between panes slides. A split the same way as
  the one it is in becomes one more pane of it; a pane left empty goes. A dock with nothing showing
  takes a drop on its edge of the window.
- **Pinned or floating.** A dock is pinned beside the timeline or floats over it (the pin on a
  card). A floating dock stays until it is closed. A pinned side dock floats by itself while the
  window is too narrow to leave the timeline 560px (`squeezed`), the right one first.
- **The hide group.** `\` puts away the panels of the hide group and brings them back: by default
  State and Variations, leaving the timeline with the Script and the Assistant. Which panels
  are in it is set in Layout, on the toolbar, with where each lives and which docks float.
- **Actions.** Everything that can be done to the state at the cursor is one window, not a panel
  (`ui/Palette.tsx` round `ui/Actions.tsx`): `/`, `Ctrl+K`, the toolbar's Actions, or a right-click on
  a cell or lane, which opens it on that player. Time, a new player and a note run along the top; the
  table is a grid of players to pick from; the picked player's state and abilities sit side by side.
  It closes on each step unless Keep open is ticked. Typing in its box searches instead: every step
  open here, worded as the timeline heads it (`src/commands.ts`, pure), with the app's own commands
  and a jump to any step; `note <text>` and `add <name> as <character>` take words of their own, and
  `Shift+Enter` does one and stays.

The layout is one value (`Layout` in `layout/model.ts`, pure and tested) kept in `localStorage`; a
save from before a panel existed is made whole by `reviveLayout`. A new panel is a name in `PANELS`,
a dock in `defaultLayout` and a component in `Shell.tsx`.

## Design language

Feynmann is drawn as the grimoire is, and a change to how one of these looks is made in both. The
colours and fonts are `frontend/shared/theme/tokens.css`; the theme editor, the colour picker, the table of
hotkeys and the small controls are the grimoire's own components and CSS, in `frontend/shared/`. The rest is
the same class names over the same rules (`src/styles.css` here, `frontend/grimoire/src/styles/app.css`
there), not yet one file. As in the grimoire, nothing on the page explains itself in grey prose: a
control says what it is and a tooltip says the rest.

- **Toolbar.** `.tool` buttons: words with their key beside them (`Kbd`), or a line-drawn picture
  (`.tool-icon`, `ui/Icons.tsx`) with both in the tooltip; `data-on` marks one whose pane or panel is
  open. Library (`M`) is the grimoire's library with Feynmann's tabs: its head is the tabs, and the
  Scenarios tab has From the grimoire… beside them.
- **Panes.** Anything modal is `ui/Modal.tsx`: `.backdrop` and `.pane` with `.pane-head`, `.pane-body`
  and `.pane-foot`, closed by Escape or a click outside. One is open at a time (`pane` in
  `layout/store.ts`); the Actions window is one whose head is its search box.
- **Panels.** A `.panel` card inset from the edges, its name in the display font on `.panel-head`,
  its content in `.panel-body`; folded away it is a tab up the edge.
- **Cards.** A character's token on the timeline (in a cell, on a lane, on a column's head) brings up
  its card when the pointer has rested on it for a moment: the grimoire's `useTip`
  (`frontend/shared/ui/Tip.tsx`), through `useCharacterTip` in `ui/Art.tsx`.
- **The State panel** goes by its own shape, not the window's (a container query on its body): wider
  than it is tall, the character's card stands beside what happened and what is selected; taller
  than wide, beneath them.
- **The assistant** keeps to its panel what is said: the model and the key are in Settings
  (`ui/AssistantSettings.tsx`), and the panel asks only for the passphrase of a key kept here. What
  is typed and its bar (the model, clear, lock, send) are one field. A reply is drawn as Markdown by
  a reader of our own (`src/markdown.ts`, pure and tested; `ui/Markdown.tsx` draws it as elements,
  never as HTML, and keeps a link only if it is http, https or mailto).
- **Controls.** `ui/Controls.tsx` (over `frontend/shared/ui/Controls.tsx`): `Segmented` for one of a few, `Field` for a labelled row, `Check`,
  `Kbd`. Headings step down as the grimoire's do: `h3` in the display font for a section of a pane,
  `h4` in small capitals for a label.

## Settings

Settings (`,`, the gear; `ui/Settings.tsx`) is the grimoire's pane with Feynmann's rows in it.

- **Theme.** Light, Dark or Custom, and for Custom which of the kept themes: a field that suggests
  them as it is typed in, with Themes… beside it. Making and changing them is the library's Themes
  tab, where Edit opens the grimoire's theme editor (`frontend/shared/theme/`): the same presets, a
  colour for each part, ties between parts, fonts by name from Google Fonts, pane opacity, and a
  theme out to a file and back. The file is the
  grimoire's (`grimoire.theme`), so a theme made in either site opens in the other. Feynmann leaves
  out what it has nothing to draw with (token faces, the reveal, pictures) and, deliberately, a
  theme's own CSS: this page can hold an API key, and a stylesheet from a file someone else wrote is
  a way to read a page. `useTheme(theme, custom, { stylesheet: false })` is where that is said.
- **Layout.** Which edge each panel lives on, which panels the hide key puts away, which edges float.
- **Hotkeys.** Every key is a row of `src/hotkeys/actions.ts` (id, group, label, default), which is
  also what the toolbar reads its key caps from and what `run` acts on; the table and the rebinding
  are `frontend/shared/hotkeys/`. A key typed into a field is the field's, and with a pane open only "Actions,
  from anywhere" still answers.

What is set is kept in `localStorage` under `feynmann.settings` (`src/settings/store.ts`).

## The condensed view

Condense, above the lanes, draws consecutive steps as one column wherever nothing is hidden by it
(`src/engine/condense.ts`, pure). A column shows only the state its last step leaves, so steps share
one while no lane changes twice among them; a second change to a lane begins a new column. The clock
moving, a checkpoint, a Storyteller's pick, a branch point and the cursor always begin or end one.
Seating a table is therefore one column, and so is a night whose actions touch different players.
The column is headed by its range of steps (`0–6`), and resting the pointer on that heading brings
up a card of them (`useCard` in `frontend/shared/ui/Tip.tsx`): each with its number on the line, whose it is
and what it was, the last marked as the one whose state the column shows; clicking it goes to its
last step. It is a way of looking only: the tree is unchanged, and the setting is kept in
`localStorage`.

## The assistant

The Assistant button opens a third sidebar: a conversation with a Claude model about the state at the
cursor, which can also continue the timeline. There is no server. The page calls the Anthropic API
itself with the user's own key (`@anthropic-ai/sdk`, with the opt-in it requires for browser use).

- **The key** (`src/assistant/vault.ts`). By default it is held in memory and gone on reload. With
  "Remember on this device" it is kept in `localStorage` encrypted (AES-GCM under a key derived from a
  passphrase by PBKDF2, 600,000 rounds), and the passphrase is asked for each session. Neither makes a
  key safe from script running on the page, which nothing on a static site can. What limits that is
  the build's Content-Security-Policy (`vite.config.ts`: only the page's own script runs, and it may
  connect only to itself and `api.anthropic.com`), serving Feynmann on an origin of its own, and
  using a key from a workspace with a low spend limit. The policy is for the build alone; the dev
  server has none.
- **The loop** (`src/assistant/run.ts`). One streamed Messages request per round, tools run in the
  browser, until the model stops calling them. The model and what it has said are per tab; the model
  choice is kept. Each message carries the state at the cursor as text (`context.ts`); the system
  prompt holds how the engine models a game, the script's characters with their modelled actions,
  the script's night order with a trigger's places marked, and the rules the rulepack carries
  (`Rulepack.theory`, some 20,000 tokens for Clocktower), and is cached. The rules are the
  authority. The state it is given includes the day as it stands, what the night asks for next and still owes,
  where the clock may go, a choice still open, the
  alternatives the last step turned on and the record; where the editor does not compute what the rules
  decide (what a player is told, madness) the assistant applies them itself and records the result as notes. Requests on models that support it ask the API to retry a declined request on
  another model (`fallbacks`); drop the two fields in `run.ts` to turn that off.
- **Proposals**. `propose_steps` takes steps written by name (`steps.ts` resolves them against the
  state each lands on: players by name, characters by id, name or Discord emoji) and grafts them as a
  branch after the cursor without moving it (`graft` in `engine/tree.ts`). A call is all or nothing,
  and its result tells the model what each step did and the state after. The card in the conversation
  lists the steps; Make main line goes to the branch's end, which makes it the line, and Discard
  prunes it. Until then the user's own line is untouched. What it may propose is play (`STEP_KINDS`:
  the clock, an ability's action, a note, the day's steps, a player seated, leaving or moving, the
  table laid before the first night, another arrangement of fields). The steps put in by hand are
  not among them (`HATCHES`: kill, revive, become, align, droison, end), and one asked for all the
  same is refused with how it comes about in play; a table set whole is refused once the game has
  begun, and seats nobody dead or off their character's side. So a state the assistant reaches is
  one a game reaches. The resolver still takes them where `hatches` is passed, which nothing in the
  app does for the model.
- **Notes**. Most of what happens in a game is not modelled yet (what a player learns, madness,
  claims). The `note` mutation records it as a step that changes nothing, so a pasted night can be
  written out whole.
- A new ability for the model is a new tool in `run.ts`: its result is text, and anything it does to
  the scenario should land as a branch.

## Deploying

Cloudflare, built from the root of this repository as a Worker of static assets (`wrangler.jsonc`),
as the grimoire is and as a Worker of its own:

- Build command: `bun install --frozen-lockfile && bun run feynmann:release`
- Deploy command: `bun run feynmann:deploy` (`wrangler deploy --config frontend/feynmann/wrangler.jsonc`)
- Version command, for branches other than `main`: `bun run feynmann:version` (`wrangler versions upload`, same config)
- What is served: `frontend/feynmann/dist`, named in `wrangler.jsonc`

The release is more than the build. It runs the kernel (every engine test, each table replayed with
the site's pack, the archive written), builds the page, and has `scripts/release-check.ts` look at
`dist/`: a rulepack without triggers or without the rules, any printing but the community icons, a
page without its Content-Security-Policy or a missing archive fails it, so a failing engine test or
a broken pack is never deployed. `public/_headers` keeps the page out of frames and says how long
the packs, the archive and the hashed assets are kept.

There are no environment variables and no functions; a user's API key is held in their browser and
goes only to the Anthropic API.

Blood on the Clocktower and its characters belong to The Pandemonium Institute; the pack the site
carries is offered under its Community Created Content Policy and is not affiliated with or endorsed
by it. Its icons are the community playtest set, as the grimoire's are. The official art is in
nothing deployed.
