---
id: gardener
name: Gardener
type: loric
ability: "During setup, the Storyteller chooses which player is which character, instead of the players drawing from the bag. The normal setup rules still apply."
flags: [setup]
outside: [setup, storyteller, seating, fabled]
---

# Gardener

## Official ability

> The Storyteller assigns all players' characters.

## Formal ability

> During setup, the Storyteller chooses which player is which character, instead of the players drawing from the bag. The normal setup rules still apply.

- **"instead of the players drawing from the bag"**: what "assigns" replaces.
- **"The normal setup rules still apply"**: the almanac: only who gets which token changes, not which tokens are in the game.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `setup`.
- Creates no instance and no field. It fixes `character(p,0)` for every p by the Storyteller's choice.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | Tokens are laid face down in seating order; each player in turn takes the one at their seat. | `character(p,0)` is the Storyteller's choice for every p. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Each player learns their own character from the token they take, as from a draw. Nobody is woken, asked or told anything else.

## Almanac

1. The Storyteller chooses which player is which character. [E6; outside: setup, storyteller]
2. The normal setup rules are followed: the counts of each type and every setup-changing ability apply as usual. [outside: setup]
3. The tokens are placed face down in an arrangement matching the seating and each player takes the one for their seat, one at a time, clockwise. [outside: setup, seating]
4. Example: the Storyteller chooses nine characters and gives two named players two of them; the players take their tokens and are those characters. [outside: setup]

## Outside the theory

- **setup**: assigning characters instead of drawing.
- **storyteller**: the assignment.
- **seating**: tokens laid out by seat.
- **fabled**: a Storyteller-held setup rule.
