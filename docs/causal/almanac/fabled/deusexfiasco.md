---
id: deusexfiasco
name: Deus ex Fiasco
type: fabled
ability: "At least once per game, the Storyteller makes a mistake, by accident or on purpose, then corrects it, breaking the rules if needed, and afterwards publicly says that a mistake was made and corrected, without saying what it was."
flags: [setup, public]
outside: [fabled, storyteller, public, win, death]
---

# Deus ex Fiasco

## Official ability

> At least once per game, the Storyteller will make a mistake, correct it, and publicly admit to it.

## Formal ability

> At least once per game, the Storyteller makes a mistake, by accident or on purpose, then corrects it, breaking the rules if needed, and afterwards publicly says that a mistake was made and corrected, without saying what it was.

- **"by accident or on purpose"**: the almanac: either kind counts, and the players are not told which.
- **"breaking the rules if needed"**: the correction is not bound by the rules of the game, the theory's included.
- **"without saying what it was"**: the public statement carries no content beyond the fact; an affected player may be told more in private.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `setup` (the data marks it so: it must be declared before the game begins), `public`.
- Creates no instance and no field of its own. A mistake and its correction are events of the Storyteller's that belong to no ability.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation`, at the start of the game only | `Tell(all, "the Deus ex Fiasco is in play")`. | None. |
| any time, at least once | After a mistake is corrected: `Tell(all, "a mistake was made and corrected")`, at a time the Storyteller chooses. | The mistake; its correction. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. All players are told in public that a mistake was made and corrected, at least once per game. A player whom a mistake touched may be woken again, asked again or told again outside the form of their own ability, and may be told in private what the mistake was.

## Almanac

1. The Deus ex Fiasco is declared at the start of the game and is never added later. [outside: fabled]
2. At least one mistake is made per game. An accidental one suffices; if none has happened as the final day approaches, the Storyteller must make a deliberate one before the game ends. Several mistakes, of either kind, are allowed. [outside: fabled, storyteller]
3. Every mistake is corrected, and the correction may break the rules. [outside: fabled]
4. After a mistake the Storyteller tells all players that a mistake was made and corrected, at any later time; what it was is not told to the group and may be told to an affected player in private. [outside: public]
5. Example: a player drew the Drunk token and so knows it. The Storyteller makes that player the Mayor and another player the Drunk: two character changes that no ability caused. [E5 gives their form; outside: fabled]
6. Example: a functional Empath is told 1 where the count is 0, then is woken again the same night and told 0. A functional instance was told something untrue, and a met occasion ran twice. [conflict: P4, P1]
7. Example: a functional Undertaker is deliberately shown the wrong character, then woken again and shown the right one. [conflict: P4, P1]
8. Example: the Storyteller declares the game over, then says that was a mistake and the game continues. [outside: win]
9. Example: the Storyteller announces the wrong players as dead, then corrects the announcement; no `Die` happened to them. [outside: public, death]
10. Example: the Poisoner was not woken on a night, so an occasion that presented did not run. The correction gives the Poisoner a different ability from then on: choose any number of players, the Storyteller chooses which are poisoned. [conflict: P1; outside: fabled]
11. Example: a Chambermaid's answer outside the domain of the ask (a dead player) is accepted and answered falsely on purpose; the next day the Chambermaid chooses again, by day, and is told the truth. [conflict: P1, P4]

## Outside the theory

- **fabled**: a rule that binds the Storyteller's own conduct, and corrections that are allowed to break the rules.
- **storyteller**: when and how to make a deliberate mistake.
- **public**: the announcement, and its timing.
- **win**: a wrongly declared end of the game.
- **death**: a wrongly announced death.
