---
id: slayer
name: Slayer
type: townsfolk
ability: "Once per game, during the day, publicly choose a player: if they are alive and register as the Demon, they die."
flags: [once, public]
outside: [public, death, registration, win, jinx]
---

# Slayer

## Official ability

> Once per game, during the day, publicly choose a player: if they are the Demon, they die.

## Formal ability

> Once per game, during the day, publicly choose a player: if they are alive and register as the Demon, they die.

- **"alive and"**: choosing a dead Demon does nothing.
- **"register as the Demon"**: the test reads registration, so a Recluse may die.

## Instance

- Flags: `once`, `public`.
- On the choice of p: if `alive(p)` and `registersAs(p, Demon)`, `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, until spent, when the holder declares | The holder declares publicly and chooses a player p; the Storyteller declares that p dies, or that nothing happens. | If `alive(p)` and `registersAs(p, Demon)`: `Die(p)`. |

## Experiential

On one day of the holder's choosing: declares, points at any player at the table, and hears with the town either that the player dies or that nothing happens. A droisoned Slayer declares and chooses in the same way; nothing happens, and the choice is spent (P3, L11).

## Almanac

1. The ability is used at any time during the day and must be declared to all. [outside: public]
2. If the chosen player is the Demon, they die at once; otherwise nothing happens. [P3; outside: death]
3. The town is not told the dead player's character. [outside: public]
4. A Slayer who chooses while droisoned has used the ability. [L11, P3]
5. A dead Demon chosen does not die again: nothing happens. [outside: death]
6. A player who is not the Slayer may declare and choose; the Storyteller acts as for a Slayer and says that nothing happens. [outside: public]
7. Either way the choice is spent. [P1, L11]
8. The choice is the Slayer's alone, whatever the town says. [definition of the choice]
9. If the Demon dies this way, the game may end with a good win. [outside: win]
10. A Recluse registering as the Demon dies, and the game goes on. [outside: registration]

## Outside the theory

- **public**: a public declaration and choice; the public outcome; the Storyteller treating a bluffer the same way.
- **death**: killing by day; a dead player cannot die.
- **registration**: the Recluse registering as the Demon.
- **win**: the Demon's death ending the game.
- **jinx**: Lleech.

## Jinxes

- Lleech: if the Slayer slays the Lleech host, the host dies. [outside: jinx]
