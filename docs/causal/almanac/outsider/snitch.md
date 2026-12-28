---
id: snitch
name: Snitch
type: outsider
ability: "When this ability begins, each Minion is told 3 characters that are not in play. The Storyteller chooses them separately for each Minion."
flags: []
outside: [night-order, other]
---

# Snitch

## Official ability

> Each Minion gets 3 bluffs.

## Formal ability

> When this ability begins, each Minion is told 3 characters that are not in play. The Storyteller chooses them separately for each Minion.

- **"When this ability begins"**: on the first night, or when a Snitch is created later.
- **"is told 3 characters that are not in play"**: "gets 3 bluffs" as a `Tell` with its content.
- **"separately for each Minion"**: the sets may be the same or differ, from each other and from the Demon's.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | For each Minion m: `Wake(m)`; `Tell(m, 3 characters)`. | None. Truth (P4): none of the 3 is in play. |

## Experiential

The holder is shown nothing. Each Minion, once: woken, shown 3 different characters on the script. If the Snitch is droisoned the Minions are shown 3 characters all the same (P1), which need not be out of play (P4).

## Almanac

1. Each Minion is told three not-in-play characters at the start of the game, as the Demon is. [P4]
2. The three may be the Demon's three or others. [E6]
3. Each Minion may be told a different three, or all the same. [E6]
4. On the first night the Minions are woken one at a time. [outside: night-order]
5. When a Snitch is created later in the game, all Minions are then told three not-in-play characters. [E5, E2, P2]

## Outside the theory

- **night-order**: when the Minions are woken.
- **other**: the Demon's own bluffs, which this copies.
