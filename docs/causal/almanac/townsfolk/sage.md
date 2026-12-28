---
id: sage
name: Sage
type: townsfolk
ability: "When the Demon's ability kills you, you are woken and told 2 players, alive or dead: 1 of them is the Demon that killed you."
flags: []
outside: [death, storyteller]
trigger: "the Demon killing its holder"
sheet: reminder
---

# Sage

## Official ability

> If the Demon kills you, you learn that it is 1 of 2 players.

## Formal ability

> When the Demon's ability kills you, you are woken and told 2 players, alive or dead: 1 of them is the Demon that killed you.

- **"When the Demon's ability kills you"**: a death by the Demon's attack; an execution or another cause of death opens nothing.
- **"you are told 2 players, alive or dead"**: the telling and its domain.
- **"the Demon that killed you"**: the true one of the two is the killer.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` (killed by the Demon's ability) | `Wake`; `Tell` two players. | None. Truth (P4): one of the two is the Demon that killed the holder. |

## Experiential

On the night the Demon kills them: woken and pointed at two different players at the table, alive or dead. A Sage droisoned when killed is woken and shown two players, neither of whom need be the Demon.

## Almanac

1. The occasion opens only when the Demon's ability kills the Sage; being executed does not count. [outside: death]
2. One of the two players is the Demon that killed the Sage; the other is the Storyteller's choice, alive or dead. [P4, E6; outside: storyteller]
3. The occasion is judged at the tick before the death, so the dead Sage is woken and told. [P1, P2, E3]
4. A Sage droisoned when killed by the Demon is woken and shown two players; the telling need not be true. [P1, P4, R12]
5. A Sage who dies at night from another cause (a death the Storyteller chooses after a Pit-Hag creates a Demon) is not woken. [outside: death]

## Outside the theory

- **death**: attributing a death to the Demon's ability.
- **storyteller**: the second player.

## Jinxes

- Leviathan: each night except the first, the Leviathan chooses an alive good player (different to previous nights): a chosen Sage uses their ability but does not die. [outside: jinx]
- Recluse: the Recluse registers as the Demon to the Sage if the Storyteller chooses. [outside: jinx]
- Riot: as the Leviathan, with Riot. [outside: jinx]
