---
id: librarian
name: Librarian
type: townsfolk
ability: "On your first night, you are told 2 players and an Outsider character: 1 of the 2 registers as that Outsider. If no player registers as an Outsider, you are told 0 instead."
flags: []
outside: [registration, night-order, storyteller]
---

# Librarian

## Official ability

> You start knowing that 1 of 2 players is a particular Outsider. (Or that zero are in play.)

## Formal ability

> On your first night, you are told 2 players and an Outsider character: 1 of the 2 registers as that Outsider. If no player registers as an Outsider, you are told 0 instead.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"you are told 0 instead"**: "(Or that zero are in play.)" is a second form of the same telling, true only when no player registers as an Outsider.
- **"registers as"**: a Recluse the Storyteller has register as a Minion is not an Outsider for this telling.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` either two players p, q and an Outsider character c, or 0. | None. Truth (P4): `registersAs(p, c)` or `registersAs(q, c)`; or, for 0, no player registers as an Outsider. |

## Experiential

On the first night it has the ability: woken, then either pointed to two different players and shown one Outsider character on the script, or shown 0. Never woken again.

## Almanac

1. The telling is given when the Librarian is called during the first night, or during the night the Librarian is created if that is later. [S4; outside: night-order]
2. Told once; nothing more is told. [L12, R10]
3. One of the two is that Outsider; the other is any other player, both the Storyteller's choice. [P4, E6; outside: storyteller]
4. The Drunk is an Outsider: a player whose token is the Drunk is told of as the Drunk, and the Townsfolk they think they are is not told. [theory 2.1, P4]
5. If the only Outsider in play is a Recluse and the Storyteller has it register as a Minion, the Librarian is told 0. [outside: registration]

## Outside the theory

- **registration**: a Recluse not registering as an Outsider.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **storyteller**: which Outsider and which other player.
