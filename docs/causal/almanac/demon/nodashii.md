---
id: nodashii
name: No Dashii
type: demon
ability: "Each night except the first, choose a player: they die. While this ability functions, the nearest Townsfolk to you in each direction, alive or dead, is poisoned."
flags: [standing]
outside: [seating, death, night-order]
---

# No Dashii

## Official ability

> Each night*, choose a player: they die. Your 2 Townsfolk neighbors are poisoned.

## Formal ability

> Each night except the first, choose a player: they die. While this ability functions, the nearest Townsfolk to you in each direction, alive or dead, is poisoned.

- **"Each night except the first"**: the asterisk, written out.
- **"While this ability functions"**: the poisoning is a standing state sourced by this ability, in force from setup; it lifts when the No Dashii dies, is droisoned or changes character.
- **"the nearest Townsfolk to you in each direction, alive or dead"**: what "Townsfolk neighbours" means. Outsiders, Minions and Travellers are skipped; dead Townsfolk are not.

## Instance

- Flags: `standing`.
- Standing, for q the nearest Townsfolk clockwise and q' the nearest anticlockwise of holder(x), read at each tick: `field droison(q) [x, none]`, `field droison(q') [x, none]`. A field whose target stops being that neighbour expires.
- On the choice of p: `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | `field droison(q) [x, none]` for each of the two nearest Townsfolk. |
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. The poisoning shows the No Dashii nothing.

## Almanac

1. The two poisoned players are the nearest Townsfolk clockwise and the nearest anticlockwise, whether alive or dead. [outside: seating]
2. Outsiders, Minions and Travellers between are skipped, so two Townsfolk are always poisoned. [outside: seating]
3. If the No Dashii dies or is droisoned, the two fields are not in force and those players are healthy. [A4, A5, A9]
4. If the No Dashii changes character, the fields are no longer live. [E5, L8]
5. If a poisoned Townsfolk becomes a non-Townsfolk, or another player becomes the No Dashii, the targets are read again at that tick: the old neighbours are healthy and the new ones poisoned at once. [E5, E2; standing field read at each tick; outside: seating]
6. The poisoning is in force from the start of the first night. [onInstantiation at setup, E2; outside: night-order]
7. The skipping is by character type only, not by life: when both poisoned Townsfolk are dead, the nearer alive Townsfolk beyond them are not poisoned. [outside: seating]
8. A dead No Dashii changed into another character poisons nobody; a player later changed into the No Dashii, if alive, poisons their own two Townsfolk neighbours. [E5, A2, L3]
9. Each night except the first the No Dashii chooses a player, who dies. [outside: death]

## Outside the theory

- **seating**: nearest Townsfolk in each direction, skipping other types.
- **death**: the night kill.
- **night-order**: that the poisoning is in place before anyone acts on the first night.
