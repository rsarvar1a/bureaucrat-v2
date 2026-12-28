---
id: harlot
name: Harlot
type: traveller
ability: "Each night except the first, choose an alive player: they are asked whether they agree. If they agree, you are told their character, and then the Storyteller may choose that you both die that night."
flags: []
outside: [death, storyteller, win, other]
---

# Harlot

## Official ability

> Each night*, choose a living player: if they agree, you learn their character, but you both might die.

## Formal ability

> Each night except the first, choose an alive player: they are asked whether they agree. If they agree, you are told their character, and then the Storyteller may choose that you both die that night.

- **"Each night except the first"**: the asterisk, written out.
- **"they are asked whether they agree"**: the chosen player is woken, shown that the Harlot selected them, and answers yes or no.
- **"you are told their character"**: the character only, not the alignment.
- **"the Storyteller may choose that you both die"**: "might" is the Storyteller's choice, of both deaths or neither.

## Instance

- Flags: none.
- Creates no instance and no field. If p agrees and the Storyteller so chooses: `Die(holder(x))`, `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` an alive player; `Choose` p. `Wake(p)`; `Tell(p, "the Harlot selected you")`; `Ask(p)` yes or no; `Choose`. If yes: `Wake`; `Tell(holder(x), a character)`. | Truth (P4): the character told is `character(p)`. Then the Storyteller may choose `Die(holder(x))` and `Die(p)`. |

## Experiential

Each night except the first: woken, asked for a player, answers any alive player at the table; later that night, if the chosen player agreed, woken again and shown one character token: any character on the script or a Traveller character. The chosen player is woken, shown the Harlot selected them, and answers yes or no. A droisoned Harlot is shown the same, the chosen player is still asked, the character shown need not be true (P4) and nobody dies by this ability (P3).

## Almanac

1. The chosen player decides whether to reveal; their answer is yes or no. [E6]
2. If they answer no, nothing more happens: the Harlot is not woken again and nobody dies by this ability. [definition of the occasion]
3. If they answer yes, the Harlot is told their character and not their alignment. [P4]
4. If they answer yes, the Storyteller may choose that both the Harlot and the chosen player die that night. [E6; outside: storyteller, death]
5. What a player says by day about agreeing does not bind them; only the answer given at night counts. [E6]
6. Advice, not a rule: the Storyteller should not choose the deaths where the chosen player is the Demon and the death would end the game. [outside: storyteller, win]

## Outside the theory

- **death**: the two deaths.
- **storyteller**: whether the two die.
- **win**: the advice against ending the game.
- **other**: an `Ask` and `Choose` addressed to a player who is not the holder.
