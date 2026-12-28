---
id: judge
name: Judge
type: traveller
ability: "Once per game, during a nomination for execution made by another player and before the next nomination, you may publicly choose pass or fail. Pass: the nominee is executed at once, whatever the votes. Fail: the nominee has 0 votes and is not about to die."
flags: [once, public]
outside: [voting, public, travellers]
---

# Judge

## Official ability

> Once per game, if another player nominated, you may choose to force the current execution to pass or fail.

## Formal ability

> Once per game, during a nomination for execution made by another player and before the next nomination, you may publicly choose pass or fail. Pass: the nominee is executed at once, whatever the votes. Fail: the nominee has 0 votes and is not about to die.

- **"during a nomination … before the next nomination"**: "the current execution" is the latest nomination, from its declaration until another is made, during or after the tally.
- **"made by another player"**: the Judge cannot use it on their own nomination.
- **"executed at once, whatever the votes"**: and whoever else was about to die.
- **"has 0 votes and is not about to die"**: what "fail" does to the tally.

## Instance

- Flags: `once`, `public`.
- Creates no instance and no field. Pass: `Execute(q)` for the nominee q. Fail: the tally of q is set to 0 (names of our own).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onNomination` (for execution, by a player other than holder(x)), until spent | holder(x) may declare; `Choose` pass or fail. | Pass: `Execute(q)`. Fail: q has 0 votes and is not about to die. |

## Experiential

Not woken. Used in public, so its holder is shown nothing in private. During another player's nomination the holder may say one of {pass, fail}. A droisoned Judge may still declare; the theory gives that the choice is spent (L11) and nothing follows from it (P3). The almanac does not say how the Storyteller presents this to the table.

## Almanac

1. On pass, the nominee is executed immediately, whatever votes they received and whether or not another player was about to die; the day then ends, there being one execution a day. [outside: voting]
2. On fail, the nominee is not executed today, is treated as having zero votes and is no longer about to die, and the nomination process continues. [outside: voting]
3. The ability may be used from the moment a nomination is declared, during or after the tally, until a new player is nominated; after that only on the new nominee. [outside: voting, public]
4. It may be used once. [L11]
5. It may be used only on a nomination made by a player other than the Judge. [definition of the occasion]
6. It cannot be used on an exile. [outside: travellers]
7. If the failed nominee had displaced an earlier nominee who was about to die, the earlier nominee is about to die as before. [outside: voting]

## Outside the theory

- **voting**: nominations, tallies, "about to die", executions, and one execution a day.
- **public**: an ability used by declaration in front of the town.
- **travellers**: that abilities do not affect exiles.
