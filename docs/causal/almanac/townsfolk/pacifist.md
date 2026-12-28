---
id: pacifist
name: Pacifist
type: townsfolk
ability: "While this ability functions, when a good player is executed, the Storyteller chooses whether they die or stay alive."
flags: [standing]
outside: [storyteller, death, alignment, public, voting, travellers]
---

# Pacifist

## Official ability

> Executed good players might not die.

## Formal ability

> While this ability functions, when a good player is executed, the Storyteller chooses whether they die or stay alive.

- **"While this ability functions"**: a standing state; a droisoned Pacifist saves nobody.
- **"the Storyteller chooses whether they die or stay alive"**: "might", with who decides.

## Instance

- Flags: `standing`.
- Creates no instance or field. May cancel the `Die(p)` of an executed good player p.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` (a good player is executed) | None. | The Storyteller chooses whether the executed player dies. |

## Experiential

Never woken; nothing is asked or told. A droisoned holder is shown nothing different.

## Almanac

1. When a good player is executed the Storyteller chooses whether they die or live. [E6; outside: storyteller, death, alignment]
2. The town is told that the player was executed and did not die, and not why. [outside: public]
3. An execution that does not kill is still the day's execution: there are no more nominations. [outside: voting]
4. The Storyteller may save nobody all game, or several players. [E6; outside: storyteller]
5. While the Pacifist is droisoned an executed good player dies. [A5, A6]
6. An exile is not an execution: an exiled good Traveller is not saved. [outside: travellers]
7. The Pacifist is a good player and may be saved by their own ability, which is judged before the execution. [P2]

## Outside the theory

- **storyteller**: whether to save, with no rule to settle it.
- **death**: execution without death.
- **alignment**: good players.
- **public**: what the town is told.
- **voting**: one execution a day.
- **travellers**: exile.
