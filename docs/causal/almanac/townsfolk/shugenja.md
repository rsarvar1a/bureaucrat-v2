---
id: shugenja
name: Shugenja
type: townsfolk
ability: "On your first night, you are told clockwise or anticlockwise: the direction of the evil player nearest to you. If the nearest evil player each way is the same number of steps away, the Storyteller chooses which you are told."
flags: []
outside: [seating, alignment, storyteller, night-order]
---

# Shugenja

## Official ability

> You start knowing if your closest evil player is clockwise or anti-clockwise. If equidistant, this info is arbitrary.

## Formal ability

> On your first night, you are told clockwise or anticlockwise: the direction of the evil player nearest to you. If the nearest evil player each way is the same number of steps away, the Storyteller chooses which you are told.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"you are told clockwise or anticlockwise"**: the whole domain; no distance is told.
- **"the Storyteller chooses"**: "arbitrary" is a Storyteller choice, and the telling has the same form either way.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` d ∈ {clockwise, anticlockwise}. | None. Truth (P4): the evil player fewest steps from holder(x) is in direction d; if the nearest in each direction are equally far, either d holds. |

## Experiential

On the first night it has the ability: woken, shown clockwise or anticlockwise. Never woken again.

## Almanac

1. The closest evil player is the one fewest steps from the Shugenja. [outside: seating]
2. Equidistant means the nearest evil player clockwise and the nearest anticlockwise are the same number of steps away. [outside: seating]
3. When equidistant, the Storyteller chooses which direction to tell. [E6; outside: storyteller]
4. The telling has the same form whether or not it was arbitrary; the Shugenja is not told which. [theory 6]
5. The number of steps is not told. [P4]
6. A Shugenja created mid-game is told that night. [E5, L12; outside: night-order]
7. The telling is given when the Shugenja is called during the first night, or during the night the Shugenja is created if that is later. [S4; outside: night-order]
8. The content is a direction; the signal that carries it is the Storyteller's to pick. [theory 6]

## Outside the theory

- **seating**: steps and direction round the circle.
- **alignment**: evil.
- **storyteller**: the arbitrary direction.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
