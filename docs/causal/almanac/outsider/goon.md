---
id: goon
name: Goon
type: outsider
ability: "Each night, the 1st player whose own ability has them choose you is drunk until the next dusk, while this ability functions, and you become their alignment. A choice of you made by the Storyteller does not count."
flags: []
outside: [alignment, death, protection, night-order, other]
---

# Goon

## Official ability

> Each night, the 1st player to choose you with their ability is drunk until dusk. You become their alignment.

## Formal ability

> Each night, the 1st player whose own ability has them choose you is drunk until the next dusk, while this ability functions, and you become their alignment. A choice of you made by the Storyteller does not count.

- **"whose own ability has them choose you"**: the trigger is a player's `Choose` naming the Goon, made on waking to use an ability.
- **"until the next dusk, while this ability functions"**: the drunkenness is a field sourced by the Goon ability with an expiry.
- **"A choice of you made by the Storyteller does not count"**: the almanac's ruling (the Grandmother).

## Instance

- Flags: none.
- On the first `Choose` of the night that names holder(x), by a player p using an ability: `field droison(p) [x, next dusk]`; `alignment(holder(x)) := alignment(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night`, at the first `Choose` naming holder(x) | None. | `field droison(p) [x, next dusk]`. `alignment(holder(x)) := alignment(p)`. |

## Experiential

Nothing from this ability. When the Goon's alignment really changes they are woken and shown thumbs up or down (domain: good, evil), by the general rule that a player is told a change of their alignment. A droisoned Goon makes nobody drunk and does not change alignment (P3), and is shown nothing.

## Almanac

1. Each night, the first player who wakes to use their ability and chooses the Goon is drunk at once, for that night and the next day. [A7, expiry; outside: night-order]
2. That player's use of the ability that chose the Goon does not work: a Shabaloth who chooses the Goon and then the Gossip kills neither; a Chambermaid who chooses the Goon may be told a false number. [P13, L28; Proposition 29]
3. Choices made in the same waking before the Goon is chosen stand: a Shabaloth who chooses the Gambler and then the Goon kills the Gambler and not the Goon. [P13; Proposition 29]
4. A later player who chooses the Goon the same night is not made drunk and their ability works. [P1: the night's occasion is met]
5. The Goon makes a player drunk only if that player chose the Goon. The Storyteller choosing the Goon for an ability (the Grandmother) does not count. [definition of the occasion]
6. As the Goon makes a player drunk, the Goon becomes that player's alignment. [outside: alignment]
7. Both happen even if the choosing player was already droisoned: their choice is protocol, and is made all the same. [P1, L5]
8. Chosen by the Assassin, the Goon dies and still turns evil. [outside: death]
9. At the next dusk the player is sober. [A7, expiry]
10. If the Goon's alignment changed, the Goon is woken and told the new one; if it did not, the Goon is not woken. [outside: alignment]
11. The new alignment is real to other abilities: a Tea Lady next to a Goon turned evil no longer protects her other neighbour. [outside: alignment, protection]
12. The next night is a new occasion: the first chooser is made drunk again. [P1]

## Outside the theory

- **alignment**: the Goon changing alignment, and being told.
- **death**: the Assassin's kill landing although the Assassin is made drunk.
- **protection**: the Tea Lady reading the Goon's alignment.
- **night-order**: "the 1st player" in the night.
- **other**: a trigger on another player's `Choose`, and judging an occasion part-way through (Almanac 2 and 3).

## Jinxes

- Boffin: if the Demon has the Goon ability, they cannot turn good by it. [outside: jinx]
- Pit-Hag: an evil player turned into the Goon cannot turn good by their own ability. [outside: jinx]
