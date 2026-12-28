# Roadmap: from the theory to Feynmann's engine

Written 2026-12-27 and kept current. It lists what has to be settled before the theory (draft 6, [theory.md](theory.md)) is ported into Feynmann's engine (`frontend/feynmann/src/engine/`), and what the port then consists of.

## Where things stand

- **Theory.** `theory.md` (axioms A0 to A14, P1 to P14, D0 to D9, E1 to E6, K1 to K7, G1 to G7, J1 to J4 and the rest), `library.md` (lemmas to L49), `inspirations.md` (rulings to R71), 53 propositions with 184 pictures and 65 timelines.
- **Engine.** Instances, fields of several kinds on one player, several players or one character, the active set with settling (A9, A10), a clock, the record, and a game tree of mutations. A step runs in rounds on a copy until the state is at rest (E2, `engine/step.ts`). Kills are attempts resolved together at the end of a round: protection, a death spared, an ability that answers (K1 to K6). Removal takes what is bound to what it removes, and a grant is owed again (A11, P5d); grants and beliefs are parts. The day is kept in the record and read from it (`engine/day.ts`: nominations, votes, the tally, the block, the day's execution, further executions, the second nomination). Registration is asked of the Storyteller once per reader, and a line of the record keeps how its players were (D6). What a trigger leaves waits for its place on the sheet (P11, `engine/sheet.ts`). Who has won is read where each step ends. An ability may be held by the Storyteller, who is no player (A14: a Fabled, a Loric), and a jinx is such an instance with what it changes in other abilities laid over their parts (J1 to J3). All 53 propositions are tests and hold as far as the state goes; five have a remainder that is a telling (see item 5).
- **Pack.** 181 characters with formal almanac entries and the rules as text for the assistant. 180 carry parts in the vocabulary (every one but Lil' Monsta, which no player holds), every verb of which the engine runs; each is carried through two nights and a day by a test (`tests/every.test.ts`), and those encoded after the propositions' own are held to what they do in `tests/characters.test.ts`, `tests/storyteller.test.ts` and `tests/jinxes.test.ts`. 51 of the 131 jinxes are acted on (`JINXES`); the other 80 change only what someone is told, what may be in play, or how someone may register, and are kept as their words. 12 still have the older actions, offered only where an ability has no part to run by hand. The site carries the pack with the community icons (`frontend/feynmann/public/packs/`, built from here when `docs/causal/` is present); the official-art build is private.
- **App.** Parts are offered in the Actions window, the palette and to the assistant; a Storyteller's choice inside a step is asked for after it and amends it. The Actions window has what the night asks for next and the day (nominate, who votes, the block, the execution); the Night order panel lists tonight's entries at this table as calls and reminders, with the next one marked. A step the rules refuse is not offered and never enters the tree. The assistant proposes calls, nominations, votes and executions by name and is given the night's cursor, the day, the record and the alternatives a step turned on. Scenarios are kept in folders and exported as files, with their script and, if asked, their rulepack.
- **Nothing is committed.** Everything under `docs/causal/` is git-ignored and exists in one copy.

## Decisions taken (2026-12-27)

- **Clashes inside a step.** Where two effects of one step cannot both stand, the Storyteller chooses: the engine offers each outcome as a branch.
- **First cut.** The core (the record, effects, kills, triggers, the day, registration) plus win conditions. Setup changes and what players are told stay notes. This line first said the same of Fabled and Storyteller-held abilities; nobody had ruled that, and it was set aside the same day (R71).
- **Fabled, Loric and jinxes.** A Fabled or a Loric is an ability the Storyteller holds (A14, R71). A jinx is the Storyteller's rule, not a clause of either ability, so a poisoned Soldier is still the Soldier of the Leviathan's jinx (R69); it is in force for every jinxed pair with no Djinn at the table (R70). The mechanism first, then the jinxes by kind: those that change the state are encoded, and what only changes a telling or a setup stays as its words (J4).
- **Backup.** Left to the owner; nothing is done to `docs/causal/` for it.
- **Fixtures.** The propositions become engine tests written with the Clocktower characters of their proofs, from the tracked encodings in `frontend/feynmann/scripts/clocktower-abilities.ts`. Names and mechanics are tracked; art and almanac text are not.
- **Marks.** What an ability remembers of the player it chose is a field with no effect of its own (A12, R58).
- **Reminders and delegates.** The reminder that goes with "you start knowing" is placed for an ability that worked when it was made, whatever it is told at its place on the sheet (R64). The theory says it with compound abilities (A13, R65): a delegate, semi-bound and ignoring its holder's droison, made only if the ability functions when made, places the reminder. A delegate carries only a reminder the Storyteller places unseen; a choice the holder makes is judged where it is made, so the Widow is not compound (R66), and the Lleech's host is chosen as the Lleech is made, in setup for one in from the start (R67); a Lleech with no host dies once it functions (R68). The Grandmother, the Pixie, the Bounty Hunter, the Fortune Teller, the Lycanthrope, the Puzzlemaster, the Evil Twin and the Gnome are compound in the encodings (`DELEGATES` in `clocktower-abilities.ts`, `Character.delegates`); a mark may note a character (the one the Pixie was told). All 181 characters were gone over for it on 2026-12-27: no other needs one.
- **The step rule (theory E2).** Rounds that saturate (R55): copy the state, judge what the current events set off on the copy, apply together, settle, repeat with what that produced. What stands (a standing clause that gives an event, a grant owed, `onInstantiation`) is read only where the step comes to rest, and cannot miss (R56, raised by Storytellers against the first proof of Proposition 53).

## Before the port

### 1. One rule for what happens inside a step: done

- Written as E2, with lemmas L46 and L47 and rulings R55 and R56.
- Proved under it and accepted: Propositions 47 to 53 (`propositions/steps/`), which came through `propositions/in-flight/`.
- Re-checked against it and against the axioms amended in place (A4, A8, P14, K1, K4, D4, D4a, D5, L6, L38): Propositions 1 to 46 and the lemmas. By reading every step that cites one of them, not by the engine. One gap found: the boundary of the day, as first written, put dusk straight after the execution, which left no room for the public choice an executed Moonchild owes (Proposition 32). D4a now admits it (R57, read off the almanac). Nothing else changed.

### 2. Abilities as data: drafted

Feynmann imports no game rules: a game reaches it as a rulepack. The pack format (`frontend/feynmann/src/pack/types.ts`) must be able to say what the theory's role table says. The table has 42 abilities; the pack's `Effect` has four verbs. Needed:

- when an ability acts: called at its place on the sheet, triggered on an event, a standing clause read at rest, or a Storyteller's "may";
- field kinds: droison, protection, permission to prevent, vote weight, permission to misregister, removal;
- fields on several players as one field (A8, R48);
- kills with a cause, overriding kills (K7), replacements (K4);
- executions: the day's, further ones, a second nomination;
- triggers resolved in the tick of their event, their choices with them (P11, R78);
- look-backs at the record (D6), and standing grants (the Cannibal);
- Storyteller choices as branches;
- standing grants that are owed again (P5d), and grants that follow a description (P5a);
- win conditions, read when a step ends.

Decide the schema before engine code, and what a character outside it looks like in the app (notes only).

**The draft.** `frontend/feynmann/src/pack/ability.ts` (types only; nothing reads it yet). An ability is a list of *parts*. A part says when it comes up (creation, a call at night or by day, a trigger on an event, a standing clause read at rest, standing fields, a Storyteller's "may"), what is chosen and by whom, a condition, and effects from a closed list (a field of one of seven kinds, a kill, an answer to a kill, an execution, a change, a turn, a revival, a gain, a grant, a belief, a loss, a win, something left for the sheet, a Storyteller's either-or, a note). Conditions are data too: truth or registration of a description, counts, look-backs at the record. Win conditions are a list on the pack.

**Tested by writing.** `frontend/feynmann/scripts/clocktower-abilities.ts` encodes 75 characters in it: all 42 of the theory's table and every character Propositions 1 to 53 use. 19 of 95 parts are notes only (what a player is told, setup). It type-checks; nothing runs it.

**One addition to the theory.** A field kind `mark`, a reminder with no effect of its own (the Witch's curse, the grandchild, the Acrobat's choice, the host), so that a choice made while not functional leaves none. Agreed: A12, R58.

**In the pack.** `revivePack` reads `Character.parts` and `Rulepack.wins`, keeping a part whole or dropping it, and the Clocktower builder puts the encodings in (`tests/ability.test.ts`). The engine still runs the old `actions`; replacing them is part of each port stage.

**Left to the engine, not the pack.** The day itself (nominations, votes, the tally, one execution a day, the boundary) and the step rule are the model, as droison and instances are now.

### 3. The scope of the first cut: decided

See the decisions above. The `outside:` tags in the formal entries are stale for what the theory has since taken in (death, voting, protection, registration, night order, madness in part); they are to be reset when the pack schema says what the engine models.

### 4. The conflict notes: triaged

55 notes in the formal entries said the official text and the theory disagreed. 35 are resolved and now cite what resolves them; 20 remain, in two groups, and none of them waits on a ruling.

**Resolved**

- First-night information and its place on the sheet, twelve entries: S4.
- The Goon (two), the Chambermaid's false number, the Po between deaths: P13, each step judged when taken.
- The Moonchild, and the Pukka poisoning a dead Moonchild: P12, the kill is a call at night.
- The Boffin's new Demon (P5a) and the Demon not woken while the Boffin is droisoned (A6).
- The Drunk, the Lunatic, the Marionette: Y1, Y5, a believed ability is a phantom that does not lapse.
- The Philosopher's later arrivals: a standing field (T5). The theory's row now says so.
- The Courtier makes one player drunk, not every copy; a Pit-Hag who names a character in play does nothing. The theory's rows were changed to the almanac's.
- The Sweetheart's drunkenness follows her ability, which works when dead (R59, L49): the Sweetheart's note and the Hindu's.
- A dead Cannibal or Hermit keeps a granted ability that works when dead (R60, L48). The Bone Collector's was no conflict: what another's ability gives back is bound (R3).
- A gift that would make its own holder drunk (the Demon with the Sailor's ability from a Boffin) makes the Demon drunk by the theory; the almanac's reading is kept as a jinx between the Boffin and the Sailor (R61).
- The Storyteller can hold an ability without being a player (R62), and the Plague Doctor's gift is unbound (R63): the Plague Doctor's two notes and the Mayor's.

**Outside the first cut** (13 notes): the Storyteller breaking or correcting rules (atheist, deusexfiasco four, fiddler, toymaker), forced false information (vortox two), Travellers' immunities and repeats (barista three, beggar).

**How an ability shows itself** (7 notes, for the belief layer): the Wraith (two), the Professor, the Cult Leader, the Banshee, the poisoned Cannibal, the Fang Gu's once-per-game across instances.

### 5. Propositions as tests

Propositions 13 to 53 are proved by hand. Their states are transcribed by hand in `tools/snapshots.ts`, for drawing. Those states are the expected outputs the engine should reproduce: move them to tracked fixtures under `frontend/feynmann/tests/` in a form a test can read, and draw the pictures from the same data. This waits on the schema (item 2), which fixes the names a fixture uses.

**Checked by the engine (2026-12-27, after stages 3 to 9).** `frontend/feynmann/tests/propositions.test.ts` plays every proposition from 1 to 46 with the Clocktower characters of its proof (`tests/clocktower.ts`) and holds it to its claim; 47 to 53 are `tests/steps.test.ts`. A `todo` is the part of a claim that is a telling, which the engine does not keep (decided: what players are told stays notes).

- **Hold in full (48):** every proposition but the five below.
- **Hold as far as the state goes, the rest a telling (5):** 11 and 13 (what the Investigator is told), 16 (the Demon is told who the Marionette is), 23 (the Undertaker is told nothing), 31 (the Bounty Hunter is told a new evil player). Where a telling is of a condition the engine can read (the Town Crier's, in 22, 25 and 34), the test reads the condition as the ability would.
- **Disagreements found and mended in the engine:** a revival made by a part woke the husks where E4 replaces them (10, 11); a look back read the players as they are now where D6 reads them as they were (22, 34); a standing clause was read while the table was still being laid (a Witch seated third lost her ability before the game began).
- **Where the engine assumes more than the theory says, with no proposition against it:** a choice a delegate or a creation owes can be made before its place on the sheet comes, since the night's order is shown and not enforced (for a delegate the reminder is the same either way, A13); of two kills of one player in a round, the first is the one an escape answers (44 leaves it to the Storyteller, and the outcome is the same); an alternative not said takes its first (the player dies, the first ability answers, the player registers as they are); a death put in by hand is nobody's and nothing stops it; a vote sets nothing off; madness is never judged, so a part that turns on it is run by hand; the night's order is shown and not enforced.

### 6. Fabled, Loric and jinxes: mechanism built, first batch encoded (2026-12-27)

**The Storyteller as a holder (A14).** `STORYTELLER` is a holder that is no player: never a husk, never suspended. A character of a type the pack marks `storyteller` is put on the table with a `hold` mutation and taken off with `release`. All 25 Fabled and Loric have parts. Those that change the state: the Doomsayer (a call for a death, once per caller, with four alive), the Storm Catcher (the character named dies only by execution), the Hindu (the first four deaths reincarnated as Travellers), the Revolutionary (the pair, and one false registration), the God of Ug (the hat's second vote), the Ferryman (the dead regain their votes), the Fiddler (the win), the Ventriloquist (a permission to spare), the Bigwig, the Angel and Hell's Librarian (a penalty the Storyteller may exact). The Toymaker's permission changes no state here, since no call is forced: it is a step the Storyteller records. The rest are words.

**Jinxes (J1 to J3).** `Rulepack.jinxes`: each with `parts` the Storyteller holds as an instance of its own (`Instance.jinx`, made once both characters have been in play) and `alters`, laid over the parts of the abilities it names inside `partsOf` (a part does nothing under a condition, is replaced, is added, is dropped). An alteration may also give a part other effects where a test holds (`instead`), and the same part given by several jinxes is one part. Words added to the vocabulary for all this: `under` (a player is under a field another ability made), `named` (the character chosen in a part, by the record), `restoreVote`, `held` (the Storyteller holds an ability), `names` (what was chosen is that character), an effect under a condition (`when`), and `gain` by the Storyteller (R62: the Plague Doctor's gift is now an ability the Storyteller holds and runs).

Acted on (51): Spy and Widow with the Damsel (poisoned); the Leviathan and Riot each with the Soldier, the Monk, the Innkeeper, the Exorcist (good wins), the Grandmother (evil wins), and with the Banshee, the Farmer, the Ravenkeeper and the Sage (a choice each night, one part however many of the four are on the script: a chosen Banshee dies by the rule and has her powers by her ability, a chosen Farmer makes a Farmer); the Leviathan with the Mayor (day 5) and Riot with the Mayor (stopping the riot); the Lleech with the Slayer and the Mastermind; the Magician with the Vizier; Legion with the Engineer, the Hatter, the Minstrel, the Preacher and the Summoner (all evil players become Legion); the Vizier with the Courtier and the Preacher; the Summoner with the Pukka, and with the Courtier, the Preacher and the Engineer (the Storyteller has the Summoner ability, and the game does not end for want of a Demon); the Pit-Hag with the Cult Leader, the Ogre and the Goon and the Boffin with the Cult Leader and the Goon (no turning good; whoever chose the Goon is drunk all the same); the Yaggababble with the Exorcist; the Plague Doctor's nine (a Minion gains it, a player becomes it, or for the Baron the Storyteller changes players by hand).

Words only (80), by why:

- **What someone is told or shown (J4).** The Mathematician's four, the Cannibal with the Butler, the Zealot and the Juggler, the Magician with the Spy, the Widow, Legion, the Marionette and the Wraith, the Spy and the Widow with the Poppy Grower, the Vizier with the Alsaahir, the Investigator and the Fearmonger, the Recluse's two, the Vortox with the Banshee, the Leviathan and Riot with the King, the Summoner with the Clockmaker, the Alchemist with the Boffin.
- **What may be in play, or who chooses (J4).** The Heretic's six, the Marionette's five, the Boffin's four "cannot have" and the Village Idiot, the Bounty Hunter's two, the Pit-Hag with the Damsel and the Village Idiot, the Leviathan with the Hatter and the Pit-Hag, the Summoner with the Poppy Grower and the Lord of Typhon, the Alchemist's "is in play".
- **How someone may register.** The Spy to the Ogre (already so: the Ogre takes the alignment a player has), the Politician and the Zealot to Legion and the Vizier.
- **About an ability that is itself a note.** Lil' Monsta's six, the Mastermind's two others, the Organ Grinder's two, the Politician's with the Pit-Hag, Riot with the Atheist, the Cerenovus with the Goblin (madness), the Princess's two (her own protection already stops the Demon that night).
- **Left to the Storyteller's hand.** "Deaths tonight are arbitrary" (the Summoner with the Hatter, the Kazali and the Pit-Hag: kills put in by hand); the Scarlet Woman who would be a second Demon (with the Fang Gu and the Al-Hadikhia) and a dead player summoned as the Zombuul, which the vocabulary cannot yet say: an effect cannot leave a player living and registering as dead except as the answer to a kill.

**Limits.** "An evil player the Pit-Hag turned into X" is read off the record as: holds X now, and was evil when a Pit-Hag chose them, whatever came of that choice. The Storyteller keeps the Summoner ability once gained, though the Summoner sobers. A jinx's instance is made when both characters have been in play as instances, so an ability gained (a Philosopher's Spy) counts as the character being in play. A standing part is read with no field in force, so `under` is for triggers and calls. Whom a choice may be of is offered, never enforced (the Doomsayer's second player is the Storyteller's to get right).

### 7. Kernel verification: built (2026-12-28)

The engine's tests are the archive. A table in a test is a scenario tree, every passing test files the tables it lays (`tests/kernel.ts`), and `bun run feynmann:kernel` writes them as one importable folder, `Kernel verification`, after replaying each with the pack the site carries and holding it to the state its test checked. Two kinds:

- **Propositions** (145 scenarios): the 53 in their eight sections and Steps, the reminders and delegates, the Storyteller and jinxes, lawful play.
- **Microprops** (503): Jinxes, Characters, Rules, Storyteller, Functioning (every character against A4 to A6: working, poisoned until dusk, dead; the Goon is the one a Poisoner cannot poison) and Every character (carried through three nights and two days).

**Made lawful (2026-12-28, R72 and R73).** The first archive was wrong in a way no test caught: the engine took any choice at any time ("offered, not enforced"), and the carried-through runs gave every part the first candidate at every place in every phase, so an Al-Hadikhia chose one player three times, in setup. Three things now stand between that and the archive. The engine refuses a step that is not lawful (P15: not the ability's occasion, called twice, used in setup, a dead player's; P16: a choice its words do not allow, one left out, a player chosen twice at one call; and the day's own limits, D1 to D4), with nothing of it done and the reason kept on the state (`World.refused`). A table in a test fails on a refused step unless the test is showing the refusal, so every scenario is a game that could be played: of 10128 steps 37 are refusals, each one the point of its case. And each ability's parts are held to its own words before anything is written (`scripts/wording.ts`: when it is used, how many it chooses, whom), with the twenty places they differ listed with their reasons. It also turned up the Po, whose three were a note, and Legion, the Yaggababble, the Doomsayer and the Bigwig, whose times were not said.

**The night's order and the dead vote (2026-12-28, R74 and R75).** The engine now refuses a call at night once a place after its own has been called (S5), and a vote from a dead player who has none left (D2). Only places where something is called are in the order: 37 characters on the first night's sheet and 75 on the others'. Not in it: the triggers' places, 5 on the first night and 12 on the others (Poppy Grower, Scarlet Woman, Hatter, Barber, Sweetheart, Plague Doctor, Sage, Banshee, Farmer, Grandmother, Tor, Ravenkeeper; the Evil Twin and the Pixie were listed here too, wrongly: theirs are places where a delegate's token is set and the ability is told, R80), and 34 and 10 where the encodings call nothing (what a player starts knowing, which the engine does not keep; a creation's choice; and the Lunatic, Lil' Monsta, Wraith, Wizard, Damsel, Amnesiac, Tinker, Spy, Riot and Leviathan on other nights, which have no part called at night yet and so are not ordered, a gap of the encodings and not a claim that their places are empty). The tests' pack had no night order at all, which is why nothing caught it; it now carries the official one (`tests/night-order.ts`, held to the built pack by `scripts/kernel.ts`). Three propositions were not nights that could be played and were recast: 12's second history (a Poisoner cannot act after the Courtier, and its poison is gone by the next night: a Pukka's lasts), 14 (the Philosopher's place is before the Poisoner's: a Courtier's three nights do it) and 41 (the Philosopher chooses before the Imp kills).

**Deferred (R76, with the user's Storytellers).** Where a "1st night" ability made on a later night falls in that night's order (a Widow or an Ogre the Pit-Hag makes). It is not on the other nights' sheet, so it is given no place and may be called at any point of that night. Nothing rests on it yet.

**The night's cursor (2026-12-28, R77 to R82).** The four things the paragraph above left open were put to the user as caveats and returned as rulings: "the whole purpose of Feynmann, stated precisely, is that given the loaded formalism, the user has the property that invalid states are unrepresentable". So the night now has a cursor (`owing`: tonight's calls not yet made, by place). Nothing is called past a place still owed, and the night is not left with one owed (R77). A trigger does everything in the tick of its event, a choice it gives someone included, and a step whose choice is open halts the game; the follow-up is gone from the vocabulary, the engine, the app and the assistant (R78; Propositions 19 to 21 and 37 rewritten, the Barber's and the Hatter's formal wording changed from "then that night"). Two instances of one ability are one tick and one step (R79). A delegate's tokens, and what an ability at the table from the start is told, are calls of the first night at the ability's place (R80, S4). A call whose waking condition fails is refused (R81). The phases follow one another. In the app a refused step never enters the tree: the control for it is shut and says why. The jinxes in force are the script's (J2), which the engine had been applying for every pair of the pack. The archive: 661 scenarios, 12515 steps, of which 65 are refusals shown by their tests; an audit apart from the engine finds 2947 calls over 1401 nights, none out of its place and no unconditional call of a player alive all night left out.

Still open. Deferred by the user: where a "1st night" ability made later falls (R76), so a telling or a delegate's token of an instance made mid-game is not ordered; and the Doomsayer. Not ruled and not enforced: which calls carry a waking condition is read off the encodings (R81), not ruled character by character; the Lunatic, Lil' Monsta, Wraith, Wizard, Amnesiac, Tinker and Spy have no part called at night, so their places are not owed. What is put in by hand (a kill, a revival, a change of character or side, a droison, a table brought in from the grimoire) is taken as given, though no play need reach it: by the user's decision of 2026-12-28 these stay in the app as escape hatches ("Let's leave them in on the app (as escape hatches)") and are taken from the assistant, which proposes play only ("if these are assistant tools, rescind them from its access").

What it does not yet cover, by its own count (`--gaps`): outside the two per-character families, 67 characters are at no table, and most parts that come up by themselves (triggers, standing clauses) are exercised only where a hand-written case happens to reach them. The next microprops are one per part of each of those characters. Proposition 41's Pixie now comes by her Minstrel ability in play (poisoned at her place, told a character not in play, mad when the player marked dies) where it was put in by hand.

## Not blocking

- **The Chambermaid**: what "woke tonight due to their ability" counts. Parked.
- **Derived, not ruled.** R61 names the Sailor only; another gift that would droison its own holder follows the theory. The Banshee's powers have no source and so outlast anything; after R59 they might follow the Banshee's ability instead. The Boffin's fresh gift may be the Preacher again (Proposition 42). A removal (A11) silences works-when-dead abilities too. A Lleech poisoned when its host dies does not die then, and dies when it is next sober (R56 applied to the almanac's Courtier example). Grants and "you start knowing" are read where a step comes to rest, like any standing condition. The Moonchild's and the Klutz's public choice falls inside the boundary of the day (R57).
- **The belief layer**: what a player is told while an ability is not functional.

## The port itself

In the order it was built, each with its propositions as tests. **All nine stages are done (2026-12-27).**

1. The record (2.3): `Died`, `Survived`, `Executed`, `Nominated`, `Voted`, `Closed`, `Chose`, `Called`, stamped with their tick, each keeping how the players in it were (`src/engine/record.ts`, `make.ts`).
2. The step: rounds, the copy, saturation, standing clauses (E2). Propositions 47 to 53 (`engine/step.ts`, `engine/interp.ts`).
3. Field kinds and fields on several players; removal (A11) with grants owed again (P5d); grants and beliefs as parts. Propositions 16, 41 to 43.
4. Kills as attempts: cause, protection, permission to prevent, replacement, counting. Propositions 26 to 29, 35, 36, 44.
5. Triggers at their event (P11, P14); the night's entries read off the sheet (`engine/sheet.ts`). Propositions 18 to 21, 31, 32, 40. The order was shown and not enforced then; it is enforced since R74 and R77.
6. The day: nominations, votes, tally, the boundary, further executions, the second nomination (`engine/day.ts`). Propositions 22 to 24, 30, 33, 38, 39, 45, 46.
7. Registration and look-backs. Propositions 25, 34, 37.
8. Win conditions, read when a step ends, with `swapWin` (`tests/rules.test.ts`).
9. The assistant: given the day, the record, the night's cursor and the alternatives a step turned on, and able to propose calls, nominations, votes and executions (`assistant/steps.ts`, `assistant/context.ts`).

## Next step

Outside the first cut, in no order: what players are told (the belief layer), setup changes, exile, enforcing the night's order, and Lil' Monsta (an ability no player holds, which the Storyteller could now hold for whoever babysits). The jinxes not yet acted on are listed under item 6. Within it: the question of S4 is settled by R64 and A13 (the reminder goes by how the ability was when made, the telling by how it is at its entry). An ability encoded later whose reminder goes with a telling is written as a compound.
