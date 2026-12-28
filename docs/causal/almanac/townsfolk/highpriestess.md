---
id: highpriestess
name: High Priestess
type: townsfolk
ability: "Each night, you are told 1 player: the player the Storyteller believes you should talk to most."
flags: []
outside: [storyteller]
---

# High Priestess

## Official ability

> Each night, learn which player the Storyteller believes you should talk to most.

## Formal ability

> Each night, you are told 1 player: the player the Storyteller believes you should talk to most.

- **"you are told 1 player"**: the content of the telling.
- **"the Storyteller believes"**: kept as written; the truth of the telling is the Storyteller's own judgement.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Tell` a player p. | None. Truth (P4): p is the player the Storyteller believes holder(x) should talk to most. |

## Experiential

Each night: woken, pointed to one player at the table, alive or dead.

## Almanac

1. The player may be the same on successive nights or different each night. [P4]
2. The player may be alive or dead. [P4]
3. The player may be good or evil. [P4]
4. No criterion fixes which player: it is the Storyteller's judgement of what most helps the High Priestess and the good team. [outside: storyteller]

## Outside the theory

- **storyteller**: the truth condition is a Storyteller belief; `Holds` has nothing to check, so a functional telling and a droisoned one cannot be told apart by any rule.
