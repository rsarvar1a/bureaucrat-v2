---
id: ravenkeeper
name: Ravenkeeper
type: townsfolk
ability: "When you die at night, you are woken and choose a player, alive or dead: you are told the character they register as."
flags: []
outside: [night-order, death, registration]
trigger: "its holder's death at night"
sheet: reminder
---

# Ravenkeeper

## Official ability

> If you die at night, you are woken to choose a player: you learn their character.

## Formal ability

> When you die at night, you are woken and choose a player, alive or dead: you are told the character they register as.

- **"When you die at night"**: an occasion opened by the death; a death by day opens nothing.
- **"alive or dead"**: the domain of the choice is every player.
- **"you are told the character they register as"**: one character; a Recluse may be shown as a Minion or Demon.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` (at night) | `Wake`; `Ask` a player; `Choose` p; `Tell` a character c. | None. Truth (P4): `registersAs(p, c)`. |

## Experiential

On the night they die: woken, asked for a player, answers any player at the table, alive or dead; shown one character token from the script. A Ravenkeeper droisoned when they died is woken and asked the same, and shown a character that need not be true.

## Almanac

1. The Ravenkeeper is woken on the night they die and chooses at once. [P2, E3; outside: night-order]
2. The occasion is judged at the tick before the death, so the dead holder is still woken and, if functional then, told truly. [P1, P2, P4]
3. A dead player may be chosen. [definition of the domain]
4. Any death at night opens the occasion, including one the Mayor's ability moved onto the Ravenkeeper. [E3; outside: death]
5. The character told is the one the chosen player registers as: a Recluse may be shown as the Scarlet Woman. [P4; outside: registration]

## Outside the theory

- **night-order**: being called in the same night as the death.
- **death**: dying at night, from any cause.
- **registration**: a player shown as a character they are not.

## Jinxes

- Leviathan: each night except the first, the Leviathan chooses an alive player (different to previous nights): a chosen Ravenkeeper uses their ability but does not die. [outside: jinx]
- Riot: each night except the first, Riot chooses an alive good player (different to previous nights): a chosen Ravenkeeper uses their ability but does not die. [outside: jinx]
