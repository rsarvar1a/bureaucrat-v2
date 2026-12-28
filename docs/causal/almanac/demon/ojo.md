---
id: ojo
name: Ojo
type: demon
ability: "Each night except the first, choose a character: one player of that character dies. If no player is that character, the Storyteller chooses who dies."
flags: []
outside: [death, storyteller, other]
---

# Ojo

## Official ability

> Each night*, choose a character: they die. If they are not in play, the Storyteller chooses who dies.

## Formal ability

> Each night except the first, choose a character: one player of that character dies. If no player is that character, the Storyteller chooses who dies.

- **"one player of that character"**: with several copies in play, only one dies.
- **"If no player is that character"**: "not in play", written out.
- **"the Storyteller chooses who dies"**: kept as the official text has it; the almanac lets the Storyteller choose any player, alive or dead, good or evil, and on some scripts more than one.

## Instance

- Flags: none.
- On the choice of c: if some q has `character(q) = c`, `Die(q)` for one such q; otherwise the Storyteller chooses q: `Die(q)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a character; `Choose` c. | If c is in play: `Die(q)` for one q of character c. Otherwise the Storyteller chooses q: `Die(q)`. |

## Experiential

Each night except the first: woken, asked for a character, answers any character on the script (pointing at the sheet), good or evil. A player is not a well-formed answer. Told nothing, and not told whether the character was in play.

## Almanac

1. The answer is a character, not a player. [experiential domain; P1]
2. An evil character may be chosen. [experiential domain]
3. If several players are the chosen character, exactly one of them dies. [outside: death, other]
4. If the chosen character is in play, its player dies. [outside: death]
5. If the chosen character is not in play, the Storyteller chooses any player, who dies; the player may be dead or evil. [E6; outside: storyteller]
6. On a script with a Demon that kills more than once a night, the Storyteller may then choose more than one player to die. [outside: storyteller]

## Outside the theory

- **death**: the night kill.
- **storyteller**: the free choice of who dies, and of how many.
- **other**: which of several players of one character dies is not said.
