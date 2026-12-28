---
id: lleech
name: Lleech
type: demon
ability: "Each night except the first, choose a player: they die. As you become the Lleech, choose an alive player, your host: they are poisoned. While this ability functions, you cannot die if your host is alive, and you die if you have no host or your host is dead."
flags: []
outside: [protection, death, win, public, voting, night-order]
---

# Lleech

## Official ability

> Each night*, choose a player: they die. You start by choosing a player: they are poisoned. You die if & only if they are dead.

## Formal ability

> Each night except the first, choose a player: they die. As you become the Lleech, choose an alive player, your host: they are poisoned. While this ability functions, you cannot die if your host is alive, and you die if you have no host or your host is dead.

- **"As you become the Lleech"**: "you start by choosing". The choice is made as the ability is made (R67): while the table is laid for a Lleech in from the start, so its host is poisoned before the first night's first call; in the step that makes it for a Lleech created mid-game.
- **"an alive player"**: the almanac requires it of a Lleech created mid-game; at the start of the game every player is alive.
- **"they are poisoned"**: no expiry; the almanac says for the rest of the game. As a field sourced by this ability it is not in force while the Lleech is dead or droisoned (A9); the almanac does not say either way.
- **"While this ability functions, you cannot die … and you die"**: "if and only if" as a standing state in both directions. A droisoned Lleech can die with a living host, and does not die with a dead one until it functions again.
- **"you have no host or"**: a wording update of ours (R68). "You die if and only if they are dead" read of a Lleech with no host would never kill it and never protect it: a Lleech that was not working as it was made, and so chose to no effect, would be immortal once it worked. With no host it dies.

## Instance

- Flags: none.
- On the choice of host h: `field droison(h) [x, none]`.
- Standing: while `alive(h)`, `field protected(holder(x)) [x, none]`. While `¬alive(h)`, or while the choice has been made and there is no h: `Kill(holder(x), x)`, a standing clause, read of the saturated state only (theory E2).
- On the choice of p on a later night: `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (as it is made: in setup, or in the step that makes it; R67) | `Ask` an alive player; `Choose` h. | `field droison(h) [x, none]`. |
| `standing` | None. | While `alive(h)`: holder(x) cannot die. While h is dead, or there is no h once the choice is made: `Kill(holder(x), x)`, read where each step comes to rest (E2). |
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |

## Experiential

As it becomes the Lleech (while the table is laid, for one in from the start): asked for a player, answers any alive player at the table. Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. Told nothing at either. A Lleech droisoned at the first choice is asked the same, has no host and is not told so.

## Almanac

1. The Lleech chooses a host as it is made, who is poisoned with no expiry. A Lleech in from the start chooses while the table is laid; the first-night entry on the sheet is where the choice is asked for, not when it takes hold. [P3, A7, R67]
2. While the host is alive the Lleech cannot die. [outside: protection]
3. If the Lleech is executed while the host lives, the Storyteller announces that the player lives and not why. [outside: public, voting]
4. With the host dead, the Lleech dies: when the step in which the host died has come to rest, if the Lleech's ability functions there. [E2, K5; outside: death]
5. If that leaves only one or two players alive, good still wins: the Demon is dead. [outside: win]
6. From the second night on, players the Lleech chooses die and are not poisoned. [outside: death]
7. A Lleech created mid-game chooses a host in the step that makes it, and the host must be alive. [E5, E2, P1, R67]
8. The host of a Lleech in from the start is poisoned before anything is called on the first night: what they are told may be false, and a first-night ability of theirs does nothing (a Minion host's included). [P3, P4, R67]
9. If the Lleech is droisoned when the host dies, the Lleech does not die then. The clause is standing, not a trigger that missed: the Lleech dies when it next functions with the host dead. [A5, A6, P3, E2, L47]
10. A droisoned Lleech has no protection and dies if executed. [A5, A6; outside: protection]
11. If the host's death itself sets off what droisons the Lleech (the host a Minion who is executed, with a Minstrel in play), the Lleech is droisoned where the step comes to rest and does not die. It dies when that drunkenness ends. [E2, L46, L47, R56]
12. A Lleech that does not function as it is made (the Pit-Hag makes a poisoned player the Lleech; a Lleech who is the Puzzlemaster's drunk) chooses to no effect and has no host: the choice is its holder's, judged where it is made. [P3, R66]
13. A Lleech with no host dies: when a step comes to rest with its ability functioning. While it does not function it neither dies of that nor is protected. A Lleech whose choice is still owed is not yet one with no host. [E2, L47, R68]

## Outside the theory

- **protection**: "cannot die" while the host lives.
- **death**: the night kill; a death caused by another player being dead.
- **win**: the Demon dying with the host.
- **public**: announcing that an executed player lives.
- **voting**: execution.
- **night-order**: nothing of the host's now: it is chosen as the Lleech is made (R67).

## Jinxes

- Heretic: only one of the Lleech and the Heretic can be in play. [outside: jinx]
- Mastermind: if the Mastermind is alive and the host dies by execution, the Lleech lives and loses its ability. [outside: jinx]
- Slayer: if the Slayer slays the host, the host dies. [outside: jinx]
