---
id: poisoner
name: Poisoner
type: minion
ability: "Each night, choose a player: they are poisoned until you next choose, or until dusk if that comes first, while this ability functions."
flags: []
outside: [night-order]
---

# Poisoner

## Official ability

> Each night, choose a player: they are poisoned tonight and tomorrow day.

## Formal ability

> Each night, choose a player: they are poisoned until you next choose, or until dusk if that comes first, while this ability functions.

- **"until … dusk"**: "tonight and tomorrow day" is an expiry at the next dusk.
- **"while this ability functions"**: the poisoning is a field with this ability as its source. If the Poisoner dies or is droisoned it is not in force, and it returns if the Poisoner recovers before dusk.

## Instance

- Flags: none.
- On the choice of p: `field droison(p) [x, next dusk]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p. | `field droison(p) [x, next dusk]`. |

## Experiential

Each night: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing.

## Almanac

1. The poisoned player's ability does not function, and they are shown what they would be shown. [A5, A6, P1, R9]
2. Information a poisoned player is given may be false. [P4]
3. If the Poisoner dies, the player is no longer poisoned. [A4, A9]
4. If the Poisoner is droisoned when choosing, nobody is poisoned, and the Poisoner is not told. [P3, L5]
5. The poisoning ends at dusk. [A7 expiry]
6. The Poisoner acts before every other character on each night, so the poisoning covers everything that night. [outside: night-order]

## Outside the theory

- **night-order**: that the Poisoner is first each night.
