---
id: toymaker
name: Toymaker
type: fabled
ability: "Each night the Demon would attack, they may choose not to. Until they have done so once, they are not woken on a night when their attack could end the game. On the first night, the Minions and Demon get their starting information even with fewer than 7 players."
flags: [standing]
outside: [fabled, night-order, death, win]
---

# Toymaker

## Official ability

> The Demon may choose not to attack & must do this at least once per game. Evil players get normal starting info.

## Formal ability

> Each night the Demon would attack, they may choose not to. Until they have done so once, they are not woken on a night when their attack could end the game. On the first night, the Minions and Demon get their starting information even with fewer than 7 players.

- **"may choose not to"**: the almanac: the Demon is woken as usual and may answer no.
- **"Until they have done so once, they are not woken …"**: how the almanac enforces "must do this at least once per game".
- **"even with fewer than 7 players"**: "normal starting info" is the Minion and Demon information that small games otherwise skip.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`.
- `declined`: a monotone record, set the first time the Demon chooses not to attack.
- Standing: the Demon's attack ask has "no" in its domain. While `¬declined`, the Demon's night occasion does not come up on a night when the attack could end the game.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `firstNight` | The Minion information and Demon information steps run: Minions and Demon are told each other, and the Demon is told 3 not-in-play characters. | None. |
| `nightAfterFirst`, at the Demon's attack | The Demon may answer "no" to their ask. | On "no": nobody is attacked; `declined` is set. |
| `nightAfterFirst`, if `¬declined` and the attack could end the game | None: the Demon is not woken. | No attack tonight. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. It changes the Demon's own experiential on this script: each night the Demon wakes, the ask is answered by a player or by "no". On the first night the Demon is told who the Minions are and three good characters on the script, and each Minion is told the Demon and the other Minions, as in a game of 7 or more. A Demon not woken on the last night is shown nothing, and can tell that from a night on which they are woken.

## Almanac

1. On the first night the Minions and the Demon learn who each other are and the Demon learns three not-in-play characters, although there are fewer than 7 players. [outside: night-order]
2. Each night the Demon wakes they may choose to attack nobody; doing so once satisfies the requirement. [E6; outside: death]
3. If the Demon has not yet declined and tonight's attack could end the game, the Demon is not woken and does not act tonight. The occasion is held not to come up; if it is held to come up, an instance that presents has an occasion that does not run. [outside: night-order; conflict: P1 on the second reading]
4. The Toymaker is declared at the start of the game. [outside: fabled]
5. Example: an Imp declines on the second night with five alive, and so may kill on the third night with four alive. [outside: night-order, death]
6. Example: an Imp attacks on the second night; on the third, with three alive, it has not declined and is not woken. [outside: night-order, win]

## Outside the theory

- **fabled**: a Storyteller-held rule that alters the Demon's ability and the first night.
- **night-order**: the Minion and Demon information steps; an occasion withheld by the scheduler.
- **death**: an attack, and choosing not to make one.
- **win**: "could end the game".
