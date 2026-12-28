---
id: investigator
name: Investigator
type: townsfolk
ability: "On your first night, you are told 2 players and a Minion character: 1 of the 2 registers as that Minion."
flags: []
outside: [registration, night-order, storyteller, jinx]
---

# Investigator

## Official ability

> You start knowing that 1 of 2 players is a particular Minion.

## Formal ability

> On your first night, you are told 2 players and a Minion character: 1 of the 2 registers as that Minion.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"2 players and a Minion character"**: the content of the telling, as theory 9.2 has it.
- **"registers as that Minion"**: a Recluse may register as a particular Minion.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` two players p, q and a Minion character m. | None. Truth (P4): `registersAs(p, m)` or `registersAs(q, m)` at the tick judged. |

## Experiential

On the first night it has the ability: woken, pointed to two different players other than the holder, shown one Minion character on the script. Never woken again.

## Almanac

1. The telling is given when the Investigator is called during the first night, or during the night the Investigator is created if that is later. [S4; outside: night-order]
2. Told once; nothing more is told. [L12, R10]
3. One of the two is that Minion; the other is any other player, both the Storyteller's choice. [P4, E6; outside: storyteller]
4. The other player may be a Minion too: of a Spy and a Poisoner, the Investigator may be told one is the Spy. [P4]
5. A Recluse may register as a Minion, and as a particular one: of a Recluse and an Imp, the Investigator may be told one is the Poisoner. [outside: registration]

## Outside the theory

- **registration**: a Recluse registering as a named Minion that need not be in play.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **storyteller**: which Minion and which other player.
- **jinx**: the jinxes below.

## Jinxes

- Vizier: the Storyteller does not declare that the Vizier is in play. [outside: jinx]
