---
id: gambler
name: Gambler
type: townsfolk
ability: "Each night except the first, choose a player and a character: if they are not that character, you die. You are not told whether you were right."
flags: []
outside: [death]
---

# Gambler

## Official ability

> Each night*, choose a player & guess their character: if you guess wrong, you die.

## Formal ability

> Each night except the first, choose a player and a character: if they are not that character, you die. You are not told whether you were right.

- **"Each night except the first"**: the asterisk, written out.
- **"if they are not that character"**: "guess wrong", as a test on the chosen player's character.
- **"You are not told"**: the Storyteller gives no answer; the Gambler learns only by dying or not.

## Instance

- Flags: none.
- On the choice of p and c: if not `registersAs(p, c)`, `Die(holder(x))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player and a character; `Choose` p, c. | If not `registersAs(p, c)`: `Die(holder(x))`. |

## Experiential

Each night except the first: woken, asked for a player and a character, answers any player at the table (alive or dead, themself allowed) and any character on the script. Told nothing. A droisoned Gambler chooses in the same way and does not die from the guess (P3).

## Almanac

1. If the chosen player is the chosen character, nothing happens; if not, the Gambler dies. [P3; outside: death]
2. The Storyteller does not tell the Gambler whether the guess was right: the protocol has no `Tell`. [experiential]
3. The domain of the ask is any player, alive or dead, the holder included, and any character on the sheet. [experiential]
4. A Gambler who guesses right may still die that night from another ability. [outside: death]
5. The guess is tested against the player's character, not the character they claim. [theory 2.1]

## Outside the theory

- **death**: the Gambler's death at night by their own ability.
