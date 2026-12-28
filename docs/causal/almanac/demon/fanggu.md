---
id: fanggu
name: Fang Gu
type: demon
ability: "Each night except the first, choose a player: they die. The first time in the game a Fang Gu would kill an Outsider this way, that Outsider instead becomes an evil Fang Gu and you die. [+1 Outsider]"
flags: [setup]
outside: [death, protection, alignment, win, setup, other]
---

# Fang Gu

## Official ability

> Each night*, choose a player: they die. The 1st Outsider this kills becomes an evil Fang Gu & you die instead. [+1 Outsider]

## Formal ability

> Each night except the first, choose a player: they die. The first time in the game a Fang Gu would kill an Outsider this way, that Outsider instead becomes an evil Fang Gu and you die. [+1 Outsider]

- **"The first time in the game a Fang Gu would kill"**: the once is the game's, not this holder's; a later Fang Gu, the one it made included, kills Outsiders as normal.
- **"would kill"**: the jump happens only if the Outsider would really have died. An Outsider who is protected or already dead does not become a Fang Gu and the Fang Gu does not die.
- **"instead becomes an evil Fang Gu"**: a character change (E5) and a change of alignment; the Outsider does not die.
- **"and you die"**: the death the official "instead" moves onto the holder.

## Instance

- Flags: `setup`.
- On the choice of p: `Die(p)`; or, if p is an Outsider who would die and no Fang Gu has jumped this game: `Die(holder(x))`, `Change(p, Fang Gu)`, p becomes evil.
- A game-wide record `jumped`, set by the first jump and never cleared.
- Setup: one Townsfolk token is replaced by an Outsider token.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | If p is an Outsider who would die and `¬jumped`: `Die(holder(x))`; `Change(p, Fang Gu)`; p becomes evil; `jumped` is set; `Wake(p)`; `Tell(p, "you are the Fang Gu, evil")`. Otherwise `Die(p)`. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. The Fang Gu is not told whether its choice was an Outsider.

## Almanac

1. The first time a Fang Gu chooses an Outsider who would die, the Fang Gu dies, and the Outsider becomes the Fang Gu and evil. [E5; outside: death, alignment]
2. The jump is judged when the Fang Gu chooses: its death and the change are both its effect, although it is dead when the change happens. [P2, R1]
3. It happens once per game. The record stays if the Fang Gu dies or changes character, and the new Fang Gu's instance does not get a jump of its own: an Outsider it chooses dies as normal. [conflict: E5]
4. The new Fang Gu is the Demon; good wins if it dies. [outside: win]
5. The new Fang Gu is not told which players are Minions. [outside: other]
6. Setup: one extra Outsider in place of a Townsfolk. [outside: setup]
7. If the chosen Outsider does not die, there is no jump and the Fang Gu does not die. [outside: protection]
8. A dead Outsider cannot die again, so choosing one causes no jump and no death; they stay good. [outside: death]
9. The Outsider who becomes the Fang Gu did not die: no `Die` event, so none of their death triggers run, and their old instance is replaced. [E3, E5]
10. A player who is not an Outsider simply dies. [outside: death]
11. The new Fang Gu is woken and shown "you are", the Fang Gu token and a thumbs-down. [outside: alignment]

## Outside the theory

- **death**: the night kill; a death moved from one player to another.
- **protection**: a kill that would not happen.
- **alignment**: the Outsider turns evil.
- **win**: which player is the Demon after the jump.
- **setup**: +1 Outsider.
- **other**: a once that belongs to the game and not to an instance: the theory's `spent` is per instance and a fresh instance starts unspent. Minion Info and Demon Info, which the new Fang Gu does not get.

## Jinxes

- Scarlet Woman: if there would be two Demons, one of which was the Scarlet Woman, the Scarlet Woman remains the Scarlet Woman. [outside: jinx]
