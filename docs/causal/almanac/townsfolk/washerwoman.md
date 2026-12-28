---
id: washerwoman
name: Washerwoman
type: townsfolk
ability: "On your first night, you are told 2 players and a Townsfolk character: 1 of the 2 registers as that Townsfolk."
flags: []
outside: [registration, night-order, storyteller]
---

# Washerwoman

## Official ability

> You start knowing that 1 of 2 players is a particular Townsfolk.

## Formal ability

> On your first night, you are told 2 players and a Townsfolk character: 1 of the 2 registers as that Townsfolk.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"2 players and a Townsfolk character"**: the content of the telling.
- **"registers as that Townsfolk"**: a Spy may register as a particular Townsfolk.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` two players p, q and a Townsfolk character c. | None. Truth (P4): `registersAs(p, c)` or `registersAs(q, c)` at the tick judged. |

## Experiential

On the first night it has the ability: woken, pointed to two different players, shown one Townsfolk character on the script. Never woken again.

## Almanac

1. The telling is given when the Washerwoman is called during the first night, or during the night the Washerwoman is created if that is later. [S4; outside: night-order]
2. Told once; nothing more is told. [L12, R10]
3. One of the two is that Townsfolk; the other is any other player (a Demon, say), both the Storyteller's choice. [P4, E6; outside: storyteller]
4. A Spy may register as a Townsfolk, and as a particular one: of a Spy and a Scarlet Woman, the Washerwoman may be told one is the Ravenkeeper. [outside: registration]

## Outside the theory

- **registration**: a Spy registering as a named Townsfolk that need not be in play.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **storyteller**: which Townsfolk and which other player.
