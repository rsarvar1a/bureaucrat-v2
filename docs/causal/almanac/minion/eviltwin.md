---
id: eviltwin
name: Evil Twin
type: minion
ability: "On your first night, the Storyteller chooses a player of the other alignment as your twin: each of you is told who the other is and their character. While this ability functions: if the good twin is executed, evil wins, and good cannot win while both twins are alive."
flags: [standing]
outside: [win, alignment, voting, storyteller, night-order, other, jinx]
---

# Evil Twin

## Official ability

> You & an opposing player know each other. If the good player is executed, evil wins. Good can't win if you both live.

## Formal ability

> On your first night, the Storyteller chooses a player of the other alignment as your twin: each of you is told who the other is and their character. While this ability functions: if the good twin is executed, evil wins, and good cannot win while both twins are alive.

- **"the Storyteller chooses a player of the other alignment"**: who picks the twin, and that the pairing is by alignment, not by character.
- **"each of you is told who the other is and their character"**: "know each other".
- **"While this ability functions"**: a dead Evil Twin has no ability, so neither win rule holds then.
- **"the good twin"**: whichever of the two is good.

## Instance

- Flags: `standing`.
- Compound (A13): one delegate, made if x functions when it is made. The delegate, at the first-night call: the Storyteller chooses a twin q of the other alignment, `field mark(q, twin) [delegate, none]`; chosen again if the two come to share an alignment.
- Standing while functional: the two win rules.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called on the first night) | `Wake` with the twin q; `Tell` q and q's character. | `Wake(q)`; `Tell(q, holder(x), "Evil Twin")`. |
| the delegate's, at the same call | The Storyteller chooses q of the other alignment. | `field mark(q, twin)`, whether or not x functions there. |
| `standing` | None. | If the good twin is executed, evil wins. Good cannot win while both are alive. |

## Experiential

On their first night: woken together with one other player, and shown that player and one character on the script. Never woken again.

## Almanac

1. The Storyteller chooses the good player who is the twin. [E6; outside: storyteller]
2. On the first night both twins are woken, see each other, and each is shown the other's character. [P1; `Tell` to a player other than the holder]
3. If the good twin is executed, evil wins. If the Evil Twin is executed, the game goes on. [outside: win, voting]
4. A dead Evil Twin has no ability: if the good twin is executed after that, evil does not win by it. [A4, A6]
5. Good cannot win while both twins are alive, even if the Demon dies; the game goes on. [outside: win]
6. A good player who becomes the Evil Twin stays good and an evil player becomes their twin. The rules follow alignment: executing the good one of the two wins for evil, whichever holds the character. [E5; outside: alignment, win]
7. If both twins have the same alignment, the Storyteller chooses a new twin. [outside: alignment, storyteller]
8. An Evil Twin created mid-game and its twin are woken to learn each other that night. [E2, P2; outside: night-order]
9. An Evil Twin who functions when made and not at the call (poisoned on the first night) has a twin marked all the same, whatever the two are shown; both win rules follow that player once the Evil Twin functions. [A13, R64]
10. An Evil Twin who does not function when made (a poisoned player the Pit-Hag makes one) has no twin, then or once healthy, and neither win rule ever holds. [A13, R64]

## Outside the theory

- **win**: both win rules.
- **alignment**: the twins' alignments, and what happens when they match.
- **voting**: execution as the trigger.
- **storyteller**: the choice of twin.
- **night-order**: when a created Evil Twin is called.
- **other**: a selection of a player that is made again when its condition fails: P6 has this shape, but only for the ability a standing grant selects.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Plague Doctor: If the Storyteller would gain the Evil Twin ability, a player becomes the Evil Twin. [outside: jinx]
