---
id: zenomancer
name: Zenomancer
type: loric
ability: "The Storyteller privately gives one or more players a goal each, at any time. When the Storyteller judges a player's goal achieved, that player is told one true piece of information about the game, even if they are drunk or poisoned."
flags: [standing]
outside: [fabled, storyteller, other, travellers, alignment]
---

# Zenomancer

## Official ability

> One or more players each have a goal. When achieved, that player learns a piece of true info.

## Formal ability

> The Storyteller privately gives one or more players a goal each, at any time. When the Storyteller judges a player's goal achieved, that player is told one true piece of information about the game, even if they are drunk or poisoned.

- **"privately … at any time"**: the almanac: goals are given in private, at the start or during the game.
- **"When the Storyteller judges"**: the almanac: the Storyteller decides when a goal is achieved.
- **"even if they are drunk or poisoned"**: the almanac; it follows from the holder being the Storyteller.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`.
- For each player given a goal: `field goal(p, text) [x, until achieved]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| any time the Storyteller chooses | `Tell(p, a goal)` in private, or `Wake(p)` at night and show it written. | p is marked with the goal. |
| the Storyteller judges p's goal achieved | `Tell(p, one piece of information about the game)`. | None. Truth (P4): the information holds. |

## Experiential

A player given a goal: told it in private, or woken and shown it; later, if the Storyteller judges it achieved, told one piece of information. Neither the goal nor the information has a domain built from public things: both are free text of the Storyteller's. The holder is the Storyteller, never droisoned, so there is no droisoned presentation and the information is true whatever the player's state (A5, P4).

## Almanac

1. One or more players are given goals by the Storyteller, in private, at the beginning of the game or during it, different players possibly at different times. [E6; outside: storyteller]
2. A goal can be anything, about the game or beyond it. [outside: other]
3. The Storyteller judges when a goal is achieved; the player is then told one piece of information about the game. [E6, P4; outside: storyteller]
4. The information is true even if the player is drunk or poisoned, since it comes from the Zenomancer and not from their character: the telling instance's holder is the Storyteller. [A5, P4]
5. Goals may clash, and a goal may never be achieved; then nothing is told. [P1: the occasion does not come up]
6. Any player may be given a goal, Travellers and dead players included. [outside: travellers]
7. A goal may carry the condition "without telling anyone your goal". [outside: other]
8. Example: a Pit-Hag with the goal "create an evil Outsider" turns the Witch into the Sweetheart and is told that a named player is the drunk Sage. [P4; outside: alignment]
9. Example: a player whose goal the Storyteller judges achieved is told there is no Marionette in play; another whose goal is not achieved is told nothing. [P4, P1]
10. Example: two players have the same goal; the one who achieves it is told what the Demon is. [P4]

## Outside the theory

- **fabled**: a Storyteller-held ability addressed to players the Storyteller picks.
- **storyteller**: who gets a goal, what it is, and when it is achieved.
- **other**: goals and information with no domain: the theory requires every tell to have one built from public things.
- **travellers**: goals for Travellers.
- **alignment**: the example goal.
