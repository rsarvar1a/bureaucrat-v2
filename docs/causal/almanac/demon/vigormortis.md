---
id: vigormortis
name: Vigormortis
type: demon
ability: "Each night except the first, choose a player: they die. While this ability functions, each Minion it killed works even if dead, and for each the Storyteller chooses one of their 2 nearest Townsfolk, alive or dead: that Townsfolk is poisoned while the Minion is a Minion. [-1 Outsider]"
flags: [setup]
outside: [other, seating, storyteller, death, setup]
---

# Vigormortis

## Official ability

> Each night*, choose a player: they die. Minions you kill keep their ability & poison 1 Townsfolk neighbor. [-1 Outsider]

## Formal ability

> Each night except the first, choose a player: they die. While this ability functions, each Minion it killed works even if dead, and for each the Storyteller chooses one of their 2 nearest Townsfolk, alive or dead: that Townsfolk is poisoned while the Minion is a Minion. [-1 Outsider]

- **"While this ability functions"**: both the kept ability and the poisoning last only while the Vigormortis is alive, sober and still the Vigormortis.
- **"works even if dead"**: "keep their ability". The Minion's own instance is not a husk; it is still suspended if the Minion is droisoned.
- **"each Minion it killed"**: every one, not only the latest.
- **"the Storyteller chooses one of their 2 nearest Townsfolk, alive or dead"**: who chooses, and what "1 Townsfolk neighbour" means; other types are skipped.
- **"while the Minion is a Minion"**: a killed Minion who changes character stops poisoning and has no ability.

## Instance

- Flags: `setup`.
- On the choice of p: `Die(p)`.
- If p was a Minion and died: `field worksWhenDead(p) [x, none]`; the Storyteller chooses q, the nearest Townsfolk to p clockwise or anticlockwise: `field droison(q) [x, none]`, live only while p is a Minion.
- Setup: one Outsider token is replaced by a Townsfolk token.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. Then, if p was a Minion and died: `field worksWhenDead(p) [x, none]`; the Storyteller chooses q; `field droison(q) [x, none]`. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. Not told whether the chosen player was a Minion, nor which Townsfolk is poisoned.

## Almanac

1. A Minion the Vigormortis kills dies and its ability still works while the Vigormortis is alive; it is called each night as before. [outside: other, death]
2. The nearest Townsfolk to the dead Minion clockwise or anticlockwise is poisoned, alive or dead; Outsiders, Minions and Travellers are skipped; the Storyteller chooses which of the two. [E6; outside: seating, storyteller]
3. If the Vigormortis dies or otherwise stops functioning, those Townsfolk are healthy: the fields' source does not function. [A4, A5, A9]
4. Every Minion killed keeps its ability and poisons a Townsfolk, not only the latest. [one pair of fields per kill; A7]
5. A dead Minion who becomes a non-Minion character no longer poisons a Townsfolk and has no ability: the fresh printed instance is a husk. [E5, A4; outside: other]
6. A dead Minion who is droisoned does not function until sober and healthy again. [A5, A6, R2]
7. Setup: one Outsider is replaced by a Townsfolk; with no Outsider to remove, nothing is added. [outside: setup]
8. A player who is not a Minion simply dies. [outside: death]
9. What a kept ability does, it does fully: a dead Witch's curse kills, a dead Evil Twin still wins by the Good Twin's execution, a dead Pit-Hag changes characters. [A6; outside: other]
10. A Minion made by a dead Pit-Hag and then killed by the Vigormortis keeps its ability too. [E5; outside: other]
11. If the Vigormortis changes character, every killed Minion is a husk and has no ability from then on. [E5, L8, A4]

## Outside the theory

- **other**: "works even if dead" granted by a field: the theory fixes `worksWhenDead` at creation. A field that depends on two things at once, its source and its Minion staying a Minion.
- **seating**: nearest Townsfolk in each direction.
- **storyteller**: which of the two Townsfolk.
- **death**: the night kill.
- **setup**: -1 Outsider.

## Jinxes

- Mastermind: a Mastermind that has its ability keeps it if the Vigormortis dies. [outside: jinx]
