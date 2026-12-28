---
id: godfather
name: Godfather
type: minion
ability: "On your first night, you are told which Outsider characters are in play. At night, if an Outsider died during the day just ended, choose a player: they die. [-1 or +1 Outsider]"
flags: [setup]
outside: [setup, death, night-order, other, jinx]
---

# Godfather

## Official ability

> You start knowing which Outsiders are in play. If 1 died today, choose a player tonight: they die. [-1 or +1 Outsider]

## Formal ability

> On your first night, you are told which Outsider characters are in play. At night, if an Outsider died during the day just ended, choose a player: they die. [-1 or +1 Outsider]

- **"On your first night, you are told which Outsider characters"**: "start knowing" is one telling (R10), of characters, not of the players who hold them.
- **"died during the day just ended"**: "today" is the day before this night. A death at night does not count, and an execution the Outsider survives does not count.
- **"choose a player: they die"**: one choice a night however many Outsiders died.

## Instance

- Flags: `setup`.
- On the choice of p: `Die(p)`.
- Setup: one Outsider is added in place of a Townsfolk, or one removed and a Townsfolk added.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called on the first night) | `Wake`; `Tell` a set of Outsider characters. | None. Truth (P4): exactly the Outsider characters in play at the tick judged. |
| `nightAfterFirst`, if an Outsider died during the day just ended | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |

## Experiential

First night: woken, shown a set of Outsider character tokens: any subset of the Outsiders on the script, the empty set included.

A night after a day on which an Outsider died: woken, asked for a player, answers any player at the table (themself included). Told nothing. A droisoned Godfather is woken and chooses in the same way and nobody dies (P1, P3).

The occasion comes up on a hidden fact (that a player who died was an Outsider), so being woken is itself information. The almanac does not say whether a droisoned Godfather may be woken on a night when no Outsider died.

## Almanac

1. When an Outsider is executed and dies, the Godfather chooses a player that night and that player dies. [outside: death]
2. Only an Outsider's death during the day opens the occasion; an Outsider who dies at night does not. [definition of the occasion; outside: night-order]
3. In setup the Godfather adds one Outsider in place of a Townsfolk or removes one for a Townsfolk, before the tokens go in the bag. [outside: setup]
4. On its first night the Godfather is told which Outsiders are in play. [P1, P4]
5. If two Outsiders died today, the Godfather still chooses one player: there is one occasion a night. [P1]
6. An Outsider who is executed and does not die does not open the occasion. One who dies during the day by any other cause, their own ability included, does. [outside: death]
7. The Godfather may choose any player, themself included. [domain of the `Ask`]

## Outside the theory

- **setup**: the Outsider count.
- **death**: killing at night; which deaths count as an Outsider dying today.
- **night-order**: "today" as seen from the night.
- **other**: an occasion that comes up on a hidden fact, so that its presence is information; the theory does not say what a droisoned holder is shown when the fact is absent.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Heretic: Only 1 jinxed character can be in play. [outside: jinx]
