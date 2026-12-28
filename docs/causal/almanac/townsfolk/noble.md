---
id: noble
name: Noble
type: townsfolk
ability: "On your first night, you are told 3 players: exactly 1 of them registers as evil."
flags: []
outside: [registration, alignment, night-order, storyteller]
---

# Noble

## Official ability

> You start knowing 3 players, 1 and only 1 of which is evil.

## Formal ability

> On your first night, you are told 3 players: exactly 1 of them registers as evil.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"exactly 1"**: "1 and only 1": two of the three register as good.
- **"registers as evil"**: the almanac lets a Recluse be the evil one and a Spy be one of the good two.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` three players. | None. Truth (P4): exactly one of the three registers as evil at the tick judged. |

## Experiential

On the first night it has the ability: woken, pointed to three different players at the table. Never woken again.

## Almanac

1. The telling is given when the Noble is called during the first night, or during the night the Noble is created if that is later. [S4; outside: night-order]
2. Nothing is told after the first telling. [L12, R10]
3. A Noble created mid-game is a fresh instance and is told once, on its first night. [E5, L12; outside: night-order]
4. The three are two good players and one evil player; never two or three evil. [P4]
5. A Recluse who registers as evil may be the one evil player of the three. [outside: registration]
6. A Spy who registers as good may be one of the two good players, beside one other evil player. [outside: registration]
7. Which three is the Storyteller's choice. [E6; outside: storyteller]

## Outside the theory

- **registration**: Recluse as evil, Spy as good.
- **alignment**: good and evil.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **storyteller**: which three players.
