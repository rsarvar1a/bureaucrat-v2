---
id: empath
name: Empath
type: townsfolk
ability: "Each night, you are told how many of your 2 alive neighbours register as evil: 0, 1 or 2."
flags: []
outside: [seating, registration, alignment]
---

# Empath

## Official ability

> Each night, you learn how many of your 2 alive neighbors are evil.

## Formal ability

> Each night, you are told how many of your 2 alive neighbours register as evil: 0, 1 or 2.

- **"you are told … 0, 1 or 2"**: the domain of the telling is stated, since it is what a droisoned Empath is still shown (R12).
- **"register as evil"**: the count is of registration, not of alignment, so a Recluse may count and a Spy may not.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Tell` n ∈ {0, 1, 2}. | None. Truth (P4): n is the number of the two nearest alive players, one in each direction, who register as evil at the tick judged. |

## Experiential

Each night: woken, shown a number of fingers from 0 to 2.

## Almanac

1. The neighbours counted are the nearest alive player clockwise and the nearest alive player anticlockwise; dead players between are skipped. [outside: seating]
2. The Empath does not count themself. [definition of neighbour; outside: seating]
3. The number is of the tick the Empath is called, so it reflects deaths earlier that night. [P2; outside: night-order]
4. A droisoned Empath is shown a number from 0 to 2 that need not be true. [P4, R12]
5. A player who registers as evil without being evil is counted, and the reverse. [outside: registration]

## Outside the theory

- **seating**: alive neighbours.
- **registration**: counting by registration.
- **alignment**: evil.
