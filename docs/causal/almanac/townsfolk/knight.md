---
id: knight
name: Knight
type: townsfolk
ability: "On your first night, you are told 2 players, neither of whom is the Demon."
flags: []
outside: [night-order, storyteller, false-info]
---

# Knight

## Official ability

> You start knowing 2 players that are not the Demon.

## Formal ability

> On your first night, you are told 2 players, neither of whom is the Demon.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"neither of whom is the Demon"**: the only thing said of the two; their types are not told.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` two players p, q. | None. Truth (P4): neither p nor q is the Demon at the tick judged. |

## Experiential

On the first night it has the ability: woken, pointed to two different players at the table. Never woken again.

## Almanac

1. The telling is given when the Knight is called during the first night, or during the night the Knight is created if that is later. [S4; outside: night-order]
2. Nothing is told on later nights. [L12, R10]
3. The two may be Townsfolk, Outsiders or Minions; the content carries no character type. [P4]
4. Which two is the Storyteller's choice. [E6; outside: storyteller]
5. With a Vortox in play the telling must be false, so one of the two is the Demon. [outside: false-info]

## Outside the theory

- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **storyteller**: which two players.
- **false-info**: the Vortox forcing the telling to include the Demon.
