---
id: pope
name: Pope
type: loric
ability: "During setup, the Storyteller swaps one or more Townsfolk tokens for duplicates of Townsfolk or Outsider characters in play, so that some good characters are held by more than one player. The Demon's bluffs might include these characters."
flags: [setup]
outside: [setup, storyteller, night-order, fabled]
---

# Pope

## Official ability

> There are duplicate good characters in play. They might also be bluffs.

## Formal ability

> During setup, the Storyteller swaps one or more Townsfolk tokens for duplicates of Townsfolk or Outsider characters in play, so that some good characters are held by more than one player. The Demon's bluffs might include these characters.

- **"swaps one or more Townsfolk tokens for duplicates"**: the almanac's procedure: only Townsfolk tokens are given up, and the duplicate is of a character already in play.
- **"The Demon's bluffs might include these characters"**: "They might also be bluffs": the Storyteller chooses whether.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `setup`.
- Creates no instance of its own. After setup two or more players may have the same character; each has their own printed instance, distinct by holder (theory 2.2, `identity`).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | `Tell(all, "the Pope is in play")`. | The Storyteller swaps Townsfolk tokens for duplicates of an in-play Townsfolk or Outsider, once or more. |
| `firstNight`, Demon information | The Demon's three bluffs may include one, two or three duplicated characters. | None. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Nobody is woken, asked or told anything by the Pope itself. Each holder of a duplicated character is shown that character's own experiential, each for their own instance. The Demon is told three characters as bluffs as usual; with the Pope, the domain includes characters that are in play.

## Almanac

1. At least one Townsfolk or Outsider character, possibly several, is in play on more than one player. [outside: setup]
2. A character may have two copies or as many as the Storyteller has tokens for. [outside: setup, storyteller]
3. The duplicated characters may be among the three bluffs the Demon is given: one, two or all three. [E6; outside: night-order, storyteller]
4. Duplicating an Outsider may make the number of Outsiders unusual, since the token given up is a Townsfolk; duplicating a Townsfolk does not change the counts. [outside: setup]
5. Example: three players are Empaths and are told 1, 0 and 2: each instance has its own holder, neighbours and tellings. [theory 2.2; P4]
6. Example: two Generals and a Drunk who thinks they are a General; two Zealots and an evil player bluffing as a third. A duplicate does not make another holder's instance any less real. [theory 2.2; outside: setup]

## Outside the theory

- **setup**: duplicate tokens; the Outsider count.
- **storyteller**: which characters, and how many copies.
- **night-order**: the Demon's bluffs.
- **fabled**: a Storyteller-held setup rule.
