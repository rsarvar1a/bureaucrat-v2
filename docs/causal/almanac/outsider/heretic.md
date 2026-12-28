---
id: heretic
name: Heretic
type: outsider
ability: "While this ability functions, the team that would win loses and the team that would lose wins, even if you are dead."
flags: [worksWhenDead, standing]
outside: [win]
---

# Heretic

## Official ability

> Whoever wins, loses & whoever loses, wins, even if you are dead.

## Formal ability

> While this ability functions, the team that would win loses and the team that would lose wins, even if you are dead.

- **"While this ability functions"**: a standing state on the win condition, lifted while the Heretic is droisoned.
- **"would win … would lose"**: the swap is applied to the result, whatever produced it.

## Instance

- Flags: `worksWhenDead`, `standing`.
- Standing: `field winSwap [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | When the game ends, the result is reversed. |

## Experiential

Nothing: never woken, asked or told. A droisoned Heretic is shown the same nothing.

## Almanac

1. If the game ends with good winning, all good players lose and all evil players win. [outside: win]
2. If the game ends with evil winning, all evil players lose and all good players win. [outside: win]
3. This applies to every way the game ends: two players left alive, the Demon dying, an ability ending the game. [outside: win]
4. The ability functions while the Heretic is dead and not while the Heretic is droisoned. [L3 with `worksWhenDead`]
5. With a Heretic in play, a Demon who kills themself gives evil the win. [outside: win]
6. With a Heretic in play, a good player executed to leave two alive with the Demon gives good the win. [outside: win]
7. With a dead Heretic, an executed Saint gives good the win. [A4 with `worksWhenDead`; outside: win]
8. With a poisoned Heretic, the Demon's death gives good the win. [L3; outside: win]
9. With a Heretic in play, the Demon's execution gives evil the win. [outside: win]

## Outside the theory

- **win**: the whole effect.

## Jinxes

- Baron: only 1 of the two can be in play. [outside: jinx]
- Boffin: the Demon cannot have the Heretic ability. [outside: jinx]
- Godfather: only 1 of the two can be in play. [outside: jinx]
- Lleech: only 1 of the two can be in play. [outside: jinx]
- Pit-Hag: only 1 of the two can be in play. [outside: jinx]
- Spy: only 1 of the two can be in play. [outside: jinx]
- Widow: only 1 of the two can be in play. [outside: jinx]
