---
id: clockmaker
name: Clockmaker
type: townsfolk
ability: "On your first night, you are told how many steps the Demon is from its nearest Minion, in either direction, counting each seat after the Demon's up to and including the Minion's: 1 or more."
flags: []
outside: [seating, travellers, night-order, jinx]
---

# Clockmaker

## Official ability

> You start knowing how many steps from the Demon to its nearest Minion.

## Formal ability

> On your first night, you are told how many steps the Demon is from its nearest Minion, in either direction, counting each seat after the Demon's up to and including the Minion's: 1 or more.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"counting each seat after the Demon's up to and including the Minion's"**: the almanac's definition of a step.
- **"in either direction"**: the smaller of the clockwise and anticlockwise distances.
- **"1 or more"**: the domain of the telling.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` a number n ≥ 1. | None. Truth (P4): n is the least number of seats from the Demon to a Minion, clockwise or anticlockwise, at the tick judged. |

## Experiential

On the first night it has the ability: woken, shown a number of fingers, 1 upward. Never woken again.

## Almanac

1. The telling is given when the Clockmaker is called during the first night, or during the night the Clockmaker is created if that is later. [S4; outside: night-order]
2. Told on the first night only. [L12, R10]
3. The distance counts seated players from the Demon's neighbour to the nearest Minion inclusive, clockwise or anticlockwise, whichever is less: a Minion next to the Demon is 1; Minions 3 and 5 steps away give 3. [outside: seating]
4. A Traveller's seat is a step, and an evil Traveller is not a Minion: a Demon with a Traveller on each side and a Minion beyond one of them gives 2. [outside: travellers, seating]

## Outside the theory

- **seating**: steps round the circle in both directions.
- **travellers**: Travellers count as seats and never as Minions.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **jinx**: the jinxes below.

## Jinxes

- Summoner: the Summoner registers as the Demon to the Clockmaker. [outside: jinx]
