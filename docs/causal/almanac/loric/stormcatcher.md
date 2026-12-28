---
id: stormcatcher
name: Storm Catcher
type: loric
ability: "At the start of the game, the Storyteller publicly names a good character. A player of that character can die only by execution. On the first night, each evil player is told which player it is, or that the character is not in play."
flags: [standing, public]
outside: [fabled, protection, death, voting, alignment, night-order, public, storyteller, other]
---

# Storm Catcher

## Official ability

> Name a good character. If in play, they can only die by execution, but evil players learn which player it is.

## Formal ability

> At the start of the game, the Storyteller publicly names a good character. A player of that character can die only by execution. On the first night, each evil player is told which player it is, or that the character is not in play.

- **"the Storyteller publicly names"**: "Name": the Storyteller chooses and declares it to all.
- **"A player of that character"**: "If in play, they": the protection is on whoever has the character.
- **"or that the character is not in play"**: the almanac: with nobody stormcaught, the evil players are told so.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- For the q with `character(q) = g` at the start, if any: `field protected(q, except execution) [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | `Tell(all, "the Storm Catcher favours g")`. | If g is in play, its player is marked stormcaught. |
| `firstNight` | For each evil p in turn: `Wake(p)`; `Tell(p, "this player is g" and a player)`, or `Tell(p, "g is not in play")`. | None. Truth (P4): the player shown has g; or no player has g. |

## Experiential

All players: told in public which good character is named. Each evil player, on the first night: woken, shown the named character and either a player at the table or the not-in-play token. The holder is the Storyteller, never droisoned, so what a drunk or poisoned evil player is shown is still true (A5, P4).

## Almanac

1. The Storyteller declares one good character; it may be in play or not. [E6; outside: public, storyteller]
2. If it is in play, its player is marked and cannot die except by execution: when they would die otherwise, they stay alive. [outside: protection, death]
3. If that player is executed, they die. [outside: death, voting]
4. On the first night every evil player is woken in turn and shown the character and the marked player. [P4; outside: alignment, night-order]
5. If nobody is marked, every evil player is instead shown that the character is not in play. [P4; outside: alignment, night-order]
6. Example: a stormcaught General is attacked at night by the Imp and by the Godfather and does not die; days later the town executes them and they die. [outside: protection, death]
7. Example: the Empath is named and is not in play; the evil players are told so. [P4]

## Outside the theory

- **fabled**: a Storyteller-held ability whose protocol is addressed to other players.
- **protection**: cannot die except by execution.
- **death**: execution against other deaths.
- **voting**: execution.
- **alignment**: the evil players.
- **night-order**: when the evil players are woken.
- **public**: the declaration.
- **storyteller**: which character.
- **other**: whether the mark follows the character if another player becomes it later: the almanac marks the player at the start and does not say.
