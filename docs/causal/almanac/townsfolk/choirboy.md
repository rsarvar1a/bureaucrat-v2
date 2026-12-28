---
id: choirboy
name: Choirboy
type: townsfolk
ability: "When the Demon's ability kills the King, you are woken and told which player is the Demon. During setup, if no King is in play, a King replaces a Townsfolk."
flags: [setup]
outside: [setup, death, protection, night-order]
---

# Choirboy

## Official ability

> If the Demon kills the King, you learn which player is the Demon. [+the King]

## Formal ability

> When the Demon's ability kills the King, you are woken and told which player is the Demon. During setup, if no King is in play, a King replaces a Townsfolk.

- **"When the Demon's ability kills the King"**: the King must die, and by the Demon's ability.
- **"told which player"**: one player; the Demon's character is not told.
- **"During setup, if no King is in play, a King replaces a Townsfolk"**: "[+the King]" written out.

## Instance

- Flags: `setup`.
- Creates nothing. Setup: if no token is the King, one Townsfolk token is replaced by the King.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | None. | If the King is not in play, the King is added in place of a Townsfolk. |
| `onDeath` of the King, by the Demon's ability | `Wake`; `Tell` one player. | None. Truth (P4): that player is the Demon. |

## Experiential

On a night the Demon kills the King: woken and pointed at one player at the table. A droisoned Choirboy is woken and pointed at a player who need not be the Demon.

## Almanac

1. During setup, if the Choirboy is in play and the King is not, the King is added in place of a Townsfolk; if a King is in play no second one is added; a King may be in play with no Choirboy. [outside: setup]
2. The occasion opens only when the Demon's ability kills the King: an execution the Demon nominated does not count, nor a kill by a Minion such as the Assassin. [outside: death]
3. If the Demon attacks the King and the King does not die, nothing is told. [outside: death, protection]
4. The Choirboy is told the player, not the character. [definition of the domain]
5. The Choirboy is called after the Demon is put to sleep. [outside: night-order]
6. A droisoned Choirboy is woken and may be shown a player who is not the Demon. [P1, P4]

## Outside the theory

- **setup**: adding the King.
- **death**: attributing the King's death to the Demon's ability.
- **protection**: an attack that does not kill.
- **night-order**: being called straight after the Demon.
