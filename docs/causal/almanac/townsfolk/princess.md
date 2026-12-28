---
id: princess
name: Princess
type: townsfolk
ability: "On your 1st day as the Princess, if you nominate a player other than yourself and they are executed, then that night, while this ability functions, nobody dies to the Demon's ability."
flags: []
outside: [voting, death, night-order, travellers]
---

# Princess

## Official ability

> On your 1st day, if you nominated & executed a player, the Demon doesn't kill tonight.

## Formal ability

> On your 1st day as the Princess, if you nominate a player other than yourself and they are executed, then that night, while this ability functions, nobody dies to the Demon's ability.

- **"1st day as the Princess"**: the first day of this instance, so a Princess made mid-game counts from the day after she is made.
- **"nominate … and they are executed"**: the executed player must be the one the holder nominated. Executed, not killed: the player need not die.
- **"other than yourself"**: a Princess who nominates and executes herself stops nothing.
- **"that night, while this ability functions"**: the day's condition is a public record; whether the ability works is read during the night, not at the execution.
- **"nobody dies to the Demon's ability"**: the Demon is woken and chooses as usual, and the rest of its ability applies; only the deaths do not happen.

## Instance

- Flags: none.
- On the night after the first day of x, if the holder nominated the player executed that day and that player is not the holder: `field noDemonKill [x, dawn]` (notation of this entry).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day` (the first day of x) | None. Nominating and executing are the day's public process, not this ability's protocol. | None. The condition is read from the record of the day. |
| `night` (the night after that day) | None. | If the condition is met: `field noDemonKill [x, dawn]`, in force while x functions. |

## Experiential

Never woken; nothing is asked or told. A droisoned holder is shown nothing different. What the holder sees is public: whether a death is announced at dawn.

## Almanac

1. The condition is met only if the player executed is the one the holder nominated; a player executed on another's nomination does not count. [outside: voting]
2. The executed player need not die. [outside: voting, death]
3. An exile is not an execution. [outside: travellers]
4. Functioning is read at night: droisoned by day and sober at night, nobody dies to the Demon; sober by day and droisoned at night, the Demon kills. [A6, A9; the day's condition is a record, not an effect, so P3 is not judged at the execution]
5. That night, deaths from abilities other than the Demon's happen. [outside: death]
6. The Demon is woken and chooses as usual, the chosen player does not die, and every other part of the Demon's ability (poisoning, false information) applies. [P1; outside: death, night-order]
7. The holder need not nominate on the first day; then nothing happens. [definition of the condition]
8. A Princess created mid-game has a fresh instance, whose first day is the next day. [E5]
9. If the holder nominates herself and is executed, the Demon kills as usual. [definition of the condition]

## Outside the theory

- **voting**: who nominated whom, and who was executed.
- **death**: which deaths are the Demon's ability, and stopping them while the rest of that ability applies.
- **night-order**: that the Demon is still called, and "that night".
- **travellers**: exile is not execution.

## Jinxes

- Al-Hadikhia: if the Princess nominated and executed a player on her 1st day, nobody dies to the Al-Hadikhia that night. [outside: jinx]
- Cannibal: if the Cannibal nominated, executed and killed the Princess today, the Demon does not kill tonight. [outside: jinx]
