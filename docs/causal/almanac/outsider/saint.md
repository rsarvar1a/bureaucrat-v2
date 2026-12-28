---
id: saint
name: Saint
type: outsider
ability: "When you die by execution, your team loses."
flags: []
outside: [win, death, alignment, voting, travellers]
---

# Saint

## Official ability

> If you die by execution, your team loses.

## Formal ability

> When you die by execution, your team loses.

- **"When you die by execution"**: a change with its occasion: the death must happen and must be the execution's.

## Instance

- Flags: none.
- On death by execution: the holder's team loses.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution`, if holder(x) dies | None. | The game ends and the team of holder(x) loses. |

## Experiential

Nothing: never woken, asked or told. A droisoned Saint is shown the same nothing; by P3 their execution would not end the game.

## Almanac

1. If the Saint dies by execution the game ends: good loses and evil wins. The trigger is judged at the tick before the death. [E3, P2; outside: win]
2. If the Saint dies any other way, the game continues. [outside: death]
3. "Your team" is the Saint's alignment at the time: an evil Saint who is executed makes good win. [outside: win, alignment]
4. A Saint with the most votes is executed at the end of the day's nominations, and evil wins then. [outside: voting]
5. A Saint killed by a Gunslinger during nominations has not been executed; the game continues. [outside: death, travellers]
6. A Saint who is executed and does not die (the Scapegoat dies instead) does not end the game. [outside: death]

## Outside the theory

- **win**: a team losing.
- **death**: which deaths are executions, and an execution that does not kill.
- **alignment**: which team is the Saint's.
- **voting**: when an execution happens.
- **travellers**: the Gunslinger and the Scapegoat.
