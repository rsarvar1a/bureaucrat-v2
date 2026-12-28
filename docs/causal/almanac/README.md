# Formal almanac

One file per official character: its ability and its almanac entry rewritten in the terms of [theory.md](../theory.md). Exploratory: the point is as much to find what the theory cannot yet say as to say what it can.

- `<type>/<id>.md`: the formal entry. `type` is the character's team as the data has it: `townsfolk`, `outsider`, `minion`, `demon`, `traveller`, `fabled`, `loric`.
- `_source/<id>.md`: the official ability, reminders and almanac text the entry was written from. Reference only.

`grimoire/scripts/build-formal-pack.ts` reads the `ability` of every entry into `grimoire/private/clocktower-formal.rulepack.json`.

## An entry

```markdown
---
id: philosopher
name: Philosopher
type: townsfolk
ability: "Once per game, at night, choose a good character: you gain its ability, semi-bound to this one. While this ability functions, each player of that character is drunk."
flags: [once]
outside: [night-order]
---

# Philosopher

## Official ability
> the official text, quoted exactly

## Formal ability
> the same sentence as the front matter

- one bullet per clause that was reworded, saying what the rewording pins down

## Instance
flags, and every instance or field this ability creates, in the theory's notation

## Occasions
| Occasion | Protocol | Effect |

## Experiential
what its holder is shown, working or not, with the domain of each ask and tell

## Almanac
numbered formal statements, one per ruling the official almanac makes

## Outside the theory
- **tag**: what the entry needs that the theory does not have

## Jinxes
one line each, where the character has any
```

### Front matter

These keys, each on one line; `trigger` and `sheet` only where they apply. `ability` is in double quotes and contains none (use single quotes inside it). `flags` and `outside` are bracketed lists, empty as `[]`.

- `flags`: any of `once` (a once-per-game choice), `worksWhenDead`, `ignoresOwnDroison`, `setup` (changes the setup), `standing` (acts without an occasion), `public` (used in public, by day).
- `outside`: the tags below, for whatever the entry needed that the theory lacks.
- `trigger`: in double quotes, what the ability fires on, for an ability that acts when something happens and not at its place on the night sheet ([triggers.md](../triggers.md)). Left out for an ability that is called.
- `sheet`: `reminder`, for a trigger that has a place on the night sheet. Nothing happens at that place: the trigger did everything at the tick of its event (theory P11, R78).

## Writing the formal ability

It replaces the official sentence on the character sheet, so it is one to three sentences a player can read, at most about 320 characters. It must be the same ability: change the wording, never the rules. Where the official text is ambiguous and the almanac settles it, say what the almanac says.

1. **State or change.** A standing state is in the present tense with no trigger ("has", "is", "cannot die") and holds *while this ability functions*; say so where it matters. A change uses a change verb and names its occasion ("Each night, choose…", "When you die…", "On your first night…").
2. **Who chooses.** "Choose" means the holder. Anything the Storyteller picks says "the Storyteller chooses".
3. **What is told.** An ability that gives information says "you are told" and what, exactly: a number and its range, how many players, which kinds of character.
4. **How long.** Every effect has an end: "until dusk", "until you next choose", "while this ability functions", "permanently".
5. **How it is tied.** An ability given to someone is "bound to this one" (works only while this one functions) or "semi-bound" (lasts while this one exists) or "kept" (unbound).
6. **Exceptions are written out.** "Even if dead" and "even if drunk or poisoned" stay as the official text has them.
7. **Words.** "Drunk" and "poisoned" as the official text has them; "droisoned" only for "drunk or poisoned". "Registers as" where the official text says "might register as". "In play" means on a token of a player.

## Writing the rest

- **Instance.** Use the theory's notation: `new y [ability, holder, source, binding, flags]`, `field droison(q) [source, expiry]`. For something the theory has no notation for, write it the same way with a name of your own (`field protected(p) [x, dusk]`, `Die(p)`, `field registersAs(p, c) [x]`) and tag it under *Outside the theory*.
- **Occasions.** `onInstantiation`, `firstNight`, `night` (each night), `nightAfterFirst` (each night except the first), `day`, `onDeath`, `onExecution`, `onNomination`, `standing`. The first five are calls: they come up at the character's place on the sheet and are judged there. `onDeath`, `onExecution` and `onNomination` are triggers: they fire at their event and are judged just before it, whatever the night sheet says (theory P9 to P11; [triggers.md](../triggers.md)). Something a text has happen "tonight" that needs the ability working at night is a call that looks up what happened (P12).
- **Experiential.** The wake pattern and the domain of each `Ask` and `Tell`, built only from public things: the players at the table, the characters on the script, fixed ranges. This is what a droisoned holder is still shown (R9, R12).
- **Almanac.** Rewrite each ruling of the official entry as one formal statement. End each with what it rests on, in brackets: an axiom, lemma or ruling (`[A5]`, `[L7]`, `[R4]`), or `[outside: tag]`. Where the official almanac's ruling disagrees with what the theory gives, keep the almanac's and mark it `[conflict: axiom]`. Leave out strategy and flavour.
- **Jinxes.** Restate each as a rule, or `[outside: jinx]`.

## Tags for what is outside the theory

| Tag | What is missing |
|---|---|
| `registration` | A player counting as a character, type or alignment they are not. |
| `protection` | "Cannot die", and what stops a death. |
| `death` | Killing, execution, and which deaths an ability causes or replaces. |
| `alignment` | Being good or evil, and changing it. |
| `win` | Win and loss conditions. |
| `setup` | Changing which characters are in the bag, or how many of a type. |
| `night-order` | When in the night an ability is called, and what "tonight" lets it see. |
| `voting` | Nominations, votes, executions as a process. |
| `madness` | Being "mad" about something, and what counts as breaking it. |
| `public` | Things said or done in public, and what the town observes. |
| `seating` | Neighbours, distance, direction round the circle. |
| `false-info` | Information that is false by rule, not by droison (the Vortox). |
| `storyteller` | Open Storyteller discretion with no rule to settle it ("might", "may"). |
| `travellers` | Exile, and what does not apply to Travellers. |
| `fabled` | A rule the Storyteller holds, with no player holder. |
| `jinx` | A rule between two characters that neither ability text gives. |
| `other` | Anything else; say what. |
