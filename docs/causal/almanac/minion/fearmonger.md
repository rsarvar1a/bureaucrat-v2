---
id: fearmonger
name: Fearmonger
type: minion
ability: "Each night, choose a player. Until you next choose, if you nominate them and that nomination executes them, their team loses. Each time you choose a player other than your last choice, all players are told that the Fearmonger has chosen a player."
flags: []
outside: [win, voting, public, alignment, death, jinx]
---

# Fearmonger

## Official ability

> Each night, choose a player: if you nominate & execute them, their team loses. All players know if you choose a new player.

## Formal ability

> Each night, choose a player. Until you next choose, if you nominate them and that nomination executes them, their team loses. Each time you choose a player other than your last choice, all players are told that the Fearmonger has chosen a player.

- **"Until you next choose"**: only the player chosen most recently is at risk.
- **"that nomination executes them"**: the execution must come from the Fearmonger's own nomination. Whether the player dies does not matter.
- **"other than your last choice … all players are told"**: "a new player" is one different from the last night's; the first choice is always new. The telling names nobody.

## Instance

- Flags: none.
- On the choice of p: `field feared(p) [x, next choice]`.
- While it is in force: if holder(x) nominates p and that nomination executes p, p's team loses.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p. | `field feared(p) [x, next choice]`. If p is not the previous choice: `Tell(every player, "the Fearmonger has chosen a player")`. |

## Experiential

Each night: woken, asked for a player, answers any player at the table. Told nothing privately. With everyone else, hears the announcement on a night their choice changed and silence otherwise.

The almanac does not say whether a droisoned Fearmonger's new choice is announced. If the announcement is effect (P3) its absence shows the holder they are droisoned, which R9 forbids; if it is protocol the town is told of a choice that did nothing.

## Almanac

1. On the first night, when the Fearmonger chooses, all players are told so. [outside: public]
2. On a later night all players are told only if the choice differs from the previous one; the same player again is announced by nothing. [outside: public]
3. The announcement says that the Fearmonger has chosen a player, not whom. [domain of the `Tell`: one fixed sentence]
4. If the Fearmonger nominates the chosen player and that nomination results in their execution, that player's team loses and the game ends. [outside: win, voting]
5. Only the player currently chosen is at risk; an earlier choice is not. [A7 expiry at the next choice]
6. If the chosen player is executed and does not die, their team still loses. [outside: win, death]
7. If another player's nomination executes the chosen player, nothing follows. [outside: voting]
8. The team that loses is the chosen player's own, whichever it is: a Fearmonger who executes an evil player this way loses the game for evil. [outside: win, alignment]
9. An announcement shows that the Fearmonger is alive: a dead one is not called and chooses nobody. [A4, A6, P1]

## Outside the theory

- **win**: a team losing.
- **voting**: who nominated, and which nomination led to the execution.
- **public**: a telling addressed to every player; the theory does not say whether it is protocol or effect.
- **alignment**: the chosen player's team.
- **death**: execution without death.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Plague Doctor: If the Storyteller would gain the Fearmonger ability, a Minion gains it, and learns this. [outside: jinx]
- Vizier: The Vizier wakes with the Fearmonger, learns who they choose and cannot choose to immediately execute that player. [outside: jinx]
