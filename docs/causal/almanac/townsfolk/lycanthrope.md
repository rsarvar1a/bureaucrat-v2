---
id: lycanthrope
name: Lycanthrope
type: townsfolk
ability: "Each night except the first, choose an alive player: if they register as good, they die, and if they die the Demon's ability kills nobody tonight. While this ability functions, one good player, chosen by the Storyteller, registers as evil."
flags: []
outside: [death, protection, registration, alignment, win, storyteller]
---

# Lycanthrope

## Official ability

> Each night*, choose an alive player. If good, they die & the Demon doesn’t kill tonight. One good player registers as evil.

## Formal ability

> Each night except the first, choose an alive player: if they register as good, they die, and if they die the Demon's ability kills nobody tonight. While this ability functions, one good player, chosen by the Storyteller, registers as evil.

- **"Each night except the first"**: the asterisk, written out.
- **"if they register as good"**: the player who registers as evil by this ability is not killed, so the test reads registration.
- **"and if they die"**: the Demon is stopped only if the death happens.
- **"the Demon's ability kills nobody tonight"**: the Demon still wakes and chooses; a death due tonight from an earlier choice is stopped too.
- **"While this ability functions"**: the almanac says "while the Lycanthrope lives". The theory's standing state would also lift while the Lycanthrope is droisoned; the almanac does not say.
- **"chosen by the Storyteller"**: who picks the player.

## Instance

- Flags: none.
- Compound (A13): one delegate, made if x functions when it is made. The delegate: the Storyteller chooses a good player q; `field mark(q, fauxpaw) [delegate, none]`.
- Standing, while x functions: `field registersAs(q, evil) [x, none]` for the player marked.
- On the choice of p: if p registers as good, `Die(p)`; if p died, `field demonCannotKill [x, dawn]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| the delegate's, as x is made | The Storyteller chooses a good player q. | `field mark(q, fauxpaw)`. |
| `standing` | None. | The player marked registers as evil while x functions. |
| `nightAfterFirst` | `Wake`; `Ask` an alive player; `Choose` p. | If p registers as good: `Die(p)`. Then, if p died: `field demonCannotKill [x, dawn]`. |

## Experiential

Each night except the first: woken, asked for an alive player, answers any alive player (a dead choice is refused and asked again). Told nothing; not told who registers as evil. A droisoned Lycanthrope chooses in the same way and nobody dies from it (P3).

## Almanac

1. The domain of the ask is the alive players; the Storyteller refuses a dead player and asks again. [experiential]
2. If the chosen player is good, they die and the Demon cannot kill tonight. [outside: death, alignment]
3. If the chosen player is evil, they do not die and the Demon may kill tonight. [outside: death, alignment]
4. If the chosen player is good but does not die, the Demon may kill tonight. [outside: death, protection]
5. While the Lycanthrope lives, one good player registers as evil; once the holder is dead the ability is a husk and the field is not in force. [A4, A9; outside: registration]
6. The Lycanthrope cannot kill the player who registers as evil. [outside: registration]
7. That registration does not change which team the player wins with. [outside: win]
8. The player is marked by the Storyteller as the Lycanthrope is made (as the game begins, for one in from the start), from the good players. [E6, A13, R66; outside: storyteller]
9. The Demon is still woken and chooses on a night it cannot kill; the chosen player does not die. [P1; outside: death]
10. A death due tonight from the Demon's choice on an earlier night (a Pukka's poisoned player) does not happen either. [outside: death]
11. A player killed by the Lycanthrope dies as from any ability: their death triggers run. [E3]
12. When the Lycanthrope's choice kills nobody, the Demon may kill the Lycanthrope. [outside: death]
13. While the Lycanthrope is droisoned the player marked does not register as evil; the mark stays, and they do again once the Lycanthrope functions. [A9, A13]
14. A Lycanthrope who does not function when made (a poisoned player the Pit-Hag makes one) has nobody marked, then or once healthy. [A13, R64]

## Outside the theory

- **death**: killing at night, and stopping the Demon's kills for a night.
- **protection**: a chosen good player who does not die.
- **registration**: a good player registering as evil.
- **alignment**: good and evil.
- **win**: that registration does not move a player's team.
- **storyteller**: the choice of the player who registers as evil. The almanac places it at setup; it does not say what a Lycanthrope created later gets. Ruled (R64, R66): items 8 and 14.
