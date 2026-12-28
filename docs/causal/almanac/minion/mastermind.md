---
id: mastermind
name: Mastermind
type: minion
ability: "When the Demon dies by execution and the game would end, it does not: play 1 more day. If a player is executed on that day, their team loses; if nobody is, good wins."
flags: [standing]
outside: [win, voting, alignment, public, death, jinx]
---

# Mastermind

## Official ability

> If the Demon dies by execution (ending the game), play for 1 more day. If a player is then executed, their team loses.

## Formal ability

> When the Demon dies by execution and the game would end, it does not: play 1 more day. If a player is executed on that day, their team loses; if nobody is, good wins.

- **"and the game would end"**: the bracket in the official text is a condition. An execution of the Demon that does not end the game does not start the extra day.
- **"executed on that day"**: executed, whether or not they die.
- **"if nobody is, good wins"**: the almanac's ruling for the case the official text leaves out.

## Instance

- Flags: `standing`.
- On the Demon dying by execution where the game would end: the end is held off for one day (`field extraDay [x, next dusk]`).
- On that day: an executed player's team loses; with no execution, good wins.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` of the Demon, if it dies and the game would end | None. | The game goes on for one more night and day, decided as above. |

## Experiential

None. The Mastermind is never woken, asked or told anything, and is not told that the extra day has begun.

## Almanac

1. If the Demon dies by execution the game goes on, and the players are not told that the Demon died. [outside: win, public]
2. On the following day: if a good player is executed, whether or not they die, evil wins; if an evil player is executed, or nobody is, good wins. [outside: win, voting, alignment]
3. The dead Demon does not attack: its ability is lost in the usual way. [A4, A6, P1]
4. Other characters' abilities function as usual during the extra night and day. [A6: nothing here changes them]
5. If the Demon's death leaves two players alive, the game still goes on for the day: evil does not win on two alive, and good has not yet won. [outside: win]
6. The ability starts only when the execution would end the game: a Zombuul's first execution does not start it, its second does. [outside: win, death]
7. On the extra day with two players alive and no execution, good wins at nightfall. [outside: win]

## Outside the theory

- **win**: holding off the end of the game, and both outcomes of the extra day.
- **voting**: execution as the trigger and as the test.
- **alignment**: the executed player's team.
- **public**: what the players are not told.
- **death**: a Demon whose execution does not kill it.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Al-Hadikhia: If the Al-Hadikhia dies by execution, and the Mastermind is alive, the Al-Hadikhia chooses 3 good players tonight: if all 3 choose to live, evil wins. Otherwise, good wins. [outside: jinx]
- Alchemist: An Alchemist-Mastermind has no Mastermind ability & the Mastermind is not-in-play. [outside: jinx]
- Lleech: If the Mastermind is alive and the Lleech host dies by execution, the Lleech lives but loses their ability. [outside: jinx]
- Vigormortis: A Mastermind that has their ability keeps it if the Vigormortis dies. [outside: jinx]
