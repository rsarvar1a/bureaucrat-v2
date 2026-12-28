---
id: zombuul
name: Zombuul
type: demon
ability: "Each night except the first, if no player died today, choose a player: they die. The first time you would die, you instead stay alive and, from then on, register as dead."
flags: []
outside: [death, registration, win, voting, seating, public]
---

# Zombuul

## Official ability

> Each night*, if no-one died today, choose a player: they die. The 1st time you die, you live but register as dead.

## Formal ability

> Each night except the first, if no player died today, choose a player: they die. The first time you would die, you instead stay alive and, from then on, register as dead.

- **"if no player died today"**: a condition on being woken at all. A player who registers as dead by this ability today counts as having died.
- **"The first time you would die, you instead stay alive"**: the death is replaced, not undone; `alive` stays true, so the ability is not a husk and keeps acting.
- **"from then on, register as dead"**: the official text gives no end. The almanac says only that the town is not told if the Zombuul is later droisoned.

## Instance

- Flags: none.
- On the choice of p: `Die(p)`.
- Standing, once: the first `Die(holder(x))` is replaced by `field registersAs(holder(x), dead) [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, if no player died today | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |
| `standing`, the first time holder(x) would die | None to the holder. The Storyteller declares the death in public. | The death does not happen; `field registersAs(holder(x), dead) [x, none]`. |

## Experiential

Each night except the first on which no player died that day: woken, asked for a player, answers any player at the table. Told nothing. On a night after a day with a death, not woken. Whether it is woken depends only on public deaths, so a droisoned Zombuul is woken on the same nights. It is not told whether its own death was real.

## Almanac

1. The first time the Zombuul would die, for any reason, it does not die and the Storyteller declares that it did. [outside: death, public]
2. The second time, it dies, and good wins. [outside: win]
3. From then on the Zombuul registers as dead for everything except this: it still acts, the game does not end, and the game continues with just two other players alive. [outside: registration, win]
4. Registering as dead, it loses its vote token on its next vote, cannot nominate, and is not an alive neighbour to abilities that ask. [outside: registration, voting, seating]
5. Its instance is not a husk, since `alive(holder(x))` is true, so it presents and functions. [A4, A6]
6. The Zombuul is woken only if no player died that day. [P1; outside: death]
7. Executing a dead player kills nobody, so it does not stop the Zombuul waking. [outside: death, voting]
8. The Zombuul's own first "death" by day counts as a death that day: it registers as dead, and is not woken that night. [outside: registration]
9. If a droisoned Zombuul would die for the first time, the replacement is not applied: it dies, and good wins. [A5, A6, P3; outside: win]
10. If a Zombuul that registers as dead becomes droisoned, the town is not told that the player is alive. [outside: public]
11. No shroud is put on the Zombuul; its life token in the town square is flipped as for any death. [outside: public]

## Outside the theory

- **death**: killing; a death replaced by something else; "died today".
- **registration**: registering as dead while alive.
- **win**: the game continuing with a Demon that appears dead; two players alive.
- **voting**: what a player who registers as dead may do.
- **seating**: alive neighbours.
- **public**: declaring a death that did not happen; what the town square shows.

## Jinxes

- Summoner: a dead player summoned into the Zombuul has already died once. [outside: jinx]
