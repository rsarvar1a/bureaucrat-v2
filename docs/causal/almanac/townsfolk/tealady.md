---
id: tealady
name: Tea Lady
type: townsfolk
ability: "While this ability functions and both your alive neighbours are good, those 2 neighbours cannot die."
flags: [standing]
outside: [protection, seating, alignment, public, travellers]
---

# Tea Lady

## Official ability

> If both your alive neighbors are good, they can't die.

## Formal ability

> While this ability functions and both your alive neighbours are good, those 2 neighbours cannot die.

- **"While this ability functions and both … are good"**: a standing state read at every moment, so it starts and stops as neighbours die or change alignment.
- **"your alive neighbours"**: the nearest alive player in each direction.
- **"those 2 neighbours cannot die"**: "they", made definite.

## Instance

- Flags: `standing`.
- Standing, while both alive neighbours p, q of holder(x) are good: `field cannotDie(p) [x, none]`, `field cannotDie(q) [x, none]` (notation of this entry).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | While both alive neighbours are good, neither can die. |

## Experiential

Never woken; nothing is asked or told. A droisoned holder is shown nothing different.

## Almanac

1. If both alive neighbours are good, neither can die: not by the Demon, the Godfather or the Gossip, nor by execution. [outside: protection]
2. The Assassin can kill a player protected this way. [outside: protection]
3. The alive neighbours are the nearest alive player clockwise and the nearest anticlockwise; dead players between are skipped. [outside: seating]
4. If either alive neighbour is evil, neither is protected. [definition of the condition; outside: alignment]
5. The condition is read at every tick: when a neighbour dies, or a player's alignment changes, the protection starts or stops at once. [E2; outside: seating, alignment]
6. A protected player who is executed is declared executed and stays alive, with no reason given. [outside: protection, public]
7. Travellers are neighbours like any player, and a protected Traveller who is exiled stays alive. [outside: travellers]

## Outside the theory

- **protection**: "cannot die", against which causes, and the Assassin's exception.
- **seating**: alive neighbours.
- **alignment**: good neighbours, and alignment changing.
- **public**: what the town is told of an execution that does not kill.
- **travellers**: exile, and Travellers as neighbours.
