---
id: puzzlemaster
name: Puzzlemaster
type: outsider
ability: "The Storyteller chooses 1 player: they are drunk for the whole game, even if you die. Once per game, while alive, guess which player it is: you are told 1 player, the Demon if you guessed right and a player who is not the Demon if not. You are not told which."
flags: [once, worksWhenDead]
outside: [false-info, storyteller, other]
---

# Puzzlemaster

## Official ability

> 1 player is drunk, even if you die. If you guess (once) who it is, learn the Demon player, but guess wrong & get false info.

## Formal ability

> The Storyteller chooses 1 player: they are drunk for the whole game, even if you die. Once per game, while alive, guess which player it is: you are told 1 player, the Demon if you guessed right and a player who is not the Demon if not. You are not told which.

- **"The Storyteller chooses 1 player"**: who picks, before the first night.
- **"for the whole game, even if you die"**: "even if you die" covers the drunkenness only.
- **"while alive"**: the almanac: a dead Puzzlemaster has lost the guess.
- **"you are told 1 player … You are not told which"**: the telling has one form whether the guess was right or wrong.

## Instance

- Flags: `once`, `worksWhenDead` (the drunkenness only).
- Compound (A13): one delegate, made if x functions when it is made. The delegate: the Storyteller chooses p; `field mark(p, puzzle) [delegate, none]`.
- Standing: `field droison(p) [x, none]` for the player marked, which stays in force while the holder is dead.
- On the guess of q: `Tell` a player.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| the delegate's, as x is made | The Storyteller chooses p. | `field mark(p, puzzle)`. |
| `standing` | None. | `field droison(p) [x, none]` for the player marked. |
| `day` or `night`, once, while alive | `Choose` a player q, in public or privately to the Storyteller; `Tell(holder(x), a player)`, privately. | None. Truth (P4): if q is the target of this ability's field, the player told is the Demon; if not, the player told is not the Demon. |

## Experiential

Never woken. Once per game, at a time of the holder's choosing while alive: names any player, and is privately told the name of one player at the table. A droisoned Puzzlemaster is answered in the same way with any player (P4), and the guess is used (L11).

## Almanac

1. One player is drunk for the whole game, chosen by the Storyteller while preparing the first night: usually a Townsfolk, possibly an Outsider, and at need a Minion or the Demon. [E6; outside: storyteller]
2. That player is not told they are drunk. [L5]
3. Once per game the Puzzlemaster may guess, publicly or privately; whatever the guess, the Storyteller privately tells them one player. [P1, L11]
4. If the guess was right the player told is the Demon; if wrong, it is a player who is not the Demon. [P4; outside: false-info]
5. The Puzzlemaster is not told whether the guess was right. [domain of the `Tell`]
6. Only the player made drunk by this ability is a right guess; a player drunk by other means (the Sailor) is a wrong one. [theory 2.4, `fieldSource`]
7. If the Puzzlemaster dies, the player stays drunk, and the Puzzlemaster may no longer guess. [outside: other]
8. The guess is used whether right or wrong. [P1]
9. The player made drunk may be dead and is still the right guess. [theory 2.4]
10. While the Puzzlemaster is droisoned the player marked is sober; the mark stays, and they are drunk again once the Puzzlemaster functions. [A9, A13]
11. A Puzzlemaster who does not function when made (a poisoned player the Pit-Hag makes one) makes nobody drunk, then or once healthy, and every guess of theirs is a wrong one. [A13, R64]

## Outside the theory

- **false-info**: information that is false by the ability's own rule on a wrong guess.
- **storyteller**: the choice of the drunk player.
- **other**: "even if dead" on one clause of an ability and not the other: the theory's `worksWhenDead` is one flag for the whole instance. Also a private use at a time of the holder's choosing.
