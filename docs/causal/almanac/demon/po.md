---
id: po
name: Po
type: demon
ability: "Each night except the first, choose a player or no-one: a chosen player dies. If your last choice was no-one, you must instead choose 3 players: they die, in the order chosen."
flags: []
outside: [death, protection, night-order, other]
---

# Po

## Official ability

> Each night*, you may choose a player: they die. If your last choice was no-one, choose 3 players tonight.

## Formal ability

> Each night except the first, choose a player or no-one: a chosen player dies. If your last choice was no-one, you must instead choose 3 players: they die, in the order chosen.

- **"choose a player or no-one"**: "you may", with no-one as an answer that is itself a choice.
- **"your last choice"**: the last answer this ability was given, on whatever night. A night with no asking (the first, or one the Po is kept asleep) is not a choice of no-one and does not clear one.
- **"you must instead choose 3 players"**: no-one is not an answer on that night.
- **"in the order chosen"**: the three deaths are applied and judged one after another.

## Instance

- Flags: none.
- Reads its own last `Choose` (a protocol record).
- On the choice of p: `Die(p)`. On the choice of p1, p2, p3: `Die(p1)`, then `Die(p2)`, then `Die(p3)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, last choice a player or none yet | `Wake`; `Ask` a player or no-one; `Choose` p or no-one. | If p: `Die(p)`. |
| `nightAfterFirst`, last choice no-one | `Wake`; `Ask` three players, one at a time; `Choose` p1, p2, p3. | `Die(p1)`. Then `Die(p2)`. Then `Die(p3)`. Each is judged at the tick before it. |

## Experiential

Each night except the first: woken and asked. If its last answer was a player, or it has not yet answered: answers no-one (a shake of the head) or any player at the table. If its last answer was no-one: answers three players, one at a time; no-one is not allowed. Told nothing. The form depends only on its own earlier answers, so it is the same droisoned or not.

## Almanac

1. On a normal night the Po chooses one player, who dies, or no-one. [outside: death]
2. After a choice of no-one, the next choice is of three players. [P1]
3. A choice of no-one made while droisoned still makes the next choice one of three: the choice is protocol, not effect. [P1, L5]
4. When asked for three, the Po cannot answer no-one. [experiential domain; P1]
5. A choice of a player who did not die is not a choice of no-one. [P1; outside: protection]
6. The first night is not a choice of no-one. [P1: the occasion does not come up; outside: night-order]
7. A night the Po is kept from acting (the Exorcist) is not a choice of no-one, and does not replace an earlier one: the last choice is still the last `Choose`. [P1; outside: other]
8. A droisoned Po asked for three chooses three and nobody dies; the next night it is asked for one again. [P1, P3]
9. The three deaths are applied in the order chosen. [E2; outside: death]
10. If the Po becomes droisoned between two of the three deaths (by attacking a Goon), the later deaths do not happen: each death is judged when it is applied, not once for the occasion. [P13]

## Outside the theory

- **death**: night kills in order.
- **protection**: a chosen player who does not die.
- **night-order**: no occasion on the first night.
- **other**: an ability stopped from waking for a night (the Exorcist).
