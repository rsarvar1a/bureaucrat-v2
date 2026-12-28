---
id: chef
name: Chef
type: townsfolk
ability: "On your first night, you are told how many pairs of neighbouring players both register as evil: 0 or more."
flags: []
outside: [seating, registration, alignment, travellers, night-order]
---

# Chef

## Official ability

> You start knowing how many pairs of evil players there are.

## Formal ability

> On your first night, you are told how many pairs of neighbouring players both register as evil: 0 or more.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"pairs of neighbouring players"**: a pair is two players sitting next to each other; one player can be in two pairs.
- **"register as evil"**: registration is asked once per pair, so a Recluse can count in one pair and not in the other.
- **"0 or more"**: the domain of the telling; the sources give no upper bound.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` a number n ≥ 0. | None. Truth (P4): n is the number of adjacent pairs of seated players in which both register as evil at the tick judged. |

## Experiential

On the first night it has the ability: woken, shown a number of fingers, 0 upward. Never woken again.

## Almanac

1. A pair is two adjacent players. A player may be in two pairs: k evil players in a row are k − 1 pairs. [outside: seating]
2. An evil Traveller is counted like any other player, if they joined before the Chef is called. [outside: travellers, night-order]
3. A Recluse between two evil players may register as evil for one pair and as good for the other, within one telling. [outside: registration]
4. The telling is given when the Chef is called during the first night, or during the night the Chef is created if that is later. [S4; outside: night-order]
5. Nothing is told after the first telling. [L12, R10]

## Outside the theory

- **seating**: adjacent pairs round the circle.
- **registration**: registering per pair, differently within one telling; `registersAs` has one value per tick.
- **alignment**: evil.
- **travellers**: evil Travellers counting, and when they joined.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
