---
id: vortox
name: Vortox
type: demon
ability: "Each night except the first, choose a player: they die. While this ability functions, everything a Townsfolk's ability tells its holder is false, even if that Townsfolk is drunk or poisoned. Each dusk, if no player was executed that day, evil wins."
flags: [standing]
outside: [false-info, win, voting, travellers, death]
---

# Vortox

## Official ability

> Each night*, choose a player: they die. Townsfolk abilities yield false info. Each day, if no-one is executed, evil wins.

## Formal ability

> Each night except the first, choose a player: they die. While this ability functions, everything a Townsfolk's ability tells its holder is false, even if that Townsfolk is drunk or poisoned. Each dusk, if no player was executed that day, evil wins.

- **"While this ability functions"**: the falsehood is a standing state; the almanac says "while the Vortox is alive".
- **"everything a Townsfolk's ability tells its holder is false"**: "yield false info" covers every telling by a Townsfolk ability and nothing told by any other means.
- **"even if that Townsfolk is drunk or poisoned"**: the almanac's ruling; droison does not free the Storyteller to tell the truth.
- **"Each dusk"**: when the day's lack of an execution is judged.

## Instance

- Flags: `standing`.
- On the choice of p: `Die(p)`.
- Standing: `field falseInfo(q) [x, none]` for every Townsfolk q.
- Each dusk: if no execution today, evil wins.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |
| `standing` | None. | For every `Tell(q, content)` in an occasion of a Townsfolk ability: `¬Holds(content)`. |
| `day`, at dusk | None. | If no player was executed today: evil wins. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. The Vortox is told nothing about what Townsfolk were told. A Townsfolk under it has their own experiential unchanged: the same wake, the same domain.

## Almanac

1. Whenever a functional Townsfolk ability tells its holder something, the content is false. [conflict: P4; outside: false-info]
2. A droisoned Townsfolk's telling must be false too; the Storyteller is not free to tell the truth. [conflict: P4; outside: false-info]
3. The false content is still in the ability's domain: a Sage is told two players (neither the Demon), a Dreamer two characters (neither the player's), a Flowergirl or Town Crier yes or no. [L5, R12]
4. Only what a Townsfolk ability tells is affected. Rules explanations and being told of a change of one's character or alignment are true; a Townsfolk changed by a Pit-Hag is told the truth, the telling being the Pit-Hag's. [outside: false-info]
5. The falsehood holds while the Vortox is alive. [A4, A6]
6. At dusk, if nobody was executed that day, evil wins. [outside: win, voting]
7. An exile is not an execution. [outside: travellers]
8. An execution with no nomination or vote counts. [outside: voting]
9. Deaths by other means, exiles and nominations without an execution do not count. [outside: voting, travellers]
10. Every piece of information a Townsfolk ability gives by day is false as well. [outside: false-info]
11. Each night except the first the Vortox chooses a player, who dies. [outside: death]

## Outside the theory

- **false-info**: telling that must be false: P4 requires a functional telling to be true and leaves a non-functional one free.
- **win**: evil wins at dusk.
- **voting**: what counts as an execution.
- **travellers**: exile.
- **death**: the night kill.

## Jinxes

- Banshee: if the Vortox kills the Banshee, all players are told that the Banshee has died. [outside: jinx]
