---
id: gossip
name: Gossip
type: townsfolk
ability: "Each day, you may make a public statement. That night, if the statement was true, the Storyteller chooses a player: they die."
flags: [public]
outside: [public, death, storyteller, night-order]
---

# Gossip

## Official ability

> Each day, you may make a public statement. Tonight, if it was true, a player dies.

## Formal ability

> Each day, you may make a public statement. That night, if the statement was true, the Storyteller chooses a player: they die.

- **"That night"**: the death is a separate occasion from the statement, judged at night.
- **"the Storyteller chooses a player"**: who picks the player who dies.

## Instance

- Flags: `public`.
- By day: `Statement(s)`, a public event, recorded with whether s was true.
- That night, if today's statement was true: the Storyteller chooses p; `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, when the holder speaks | The holder makes a public statement; it is recorded. Told nothing. | None. |
| `nightAfterFirst` | None: the Gossip is not woken. | If today's statement was true: the Storyteller chooses a player p; `Die(p)`. |

## Experiential

Day: may make a public statement, heard by all. Told nothing by day or night; never woken. A droisoned Gossip speaks in the same way; if they are still droisoned that night, nobody dies from it (P3).

## Almanac

1. If the statement is true, the Storyteller kills a player that night; if false, nobody dies from it. [P3; outside: death, storyteller]
2. A statement counts only if the Storyteller and every player can hear and understand it and know the Gossip is using their ability, and the Storyteller knows whether it is true. [outside: public]
3. A true statement made while droisoned, by a Gossip who is sober when the night occasion comes, still kills: the statement is a recorded event, and the night occasion is judged at night. [theory 2.3, P2, P3]
4. A Gossip who dies that night before the occasion kills nobody: a husk has no effect. [A4, A6, P3]
5. Any player may be chosen to die; the choice is the Storyteller's. [E6; outside: storyteller]
6. The death does not happen on the first night, there having been no day. [outside: night-order]

## Outside the theory

- **public**: a public statement as an event, what makes it count, and its truth.
- **death**: the kill at night.
- **storyteller**: who dies; whether a statement is definite enough.
- **night-order**: when in the night the death happens.
