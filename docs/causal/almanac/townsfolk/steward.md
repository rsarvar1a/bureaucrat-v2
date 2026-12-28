---
id: steward
name: Steward
type: townsfolk
ability: "On your first night, you are told 1 player who registers as good."
flags: []
outside: [registration, alignment, night-order, storyteller]
---

# Steward

## Official ability

> You start knowing 1 good player.

## Formal ability

> On your first night, you are told 1 player who registers as good.

- **"On your first night"**: "start knowing" is one telling, given once, on the first night the holder has the ability.
- **"you are told 1 player"**: a player, with no character.
- **"registers as good"**: the almanac lets a Spy registering as good be shown.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` one player p. | None. Truth (P4): p registers as good at the tick judged. |

## Experiential

On the first night it has the ability: woken, pointed to one player at the table. Never woken again. The sources do not say whether the holder may be the player shown.

## Almanac

1. The content is a player; no character is told. [P4]
2. The telling is given when the Steward is called during the first night, or during the night the Steward is created if that is later. [S4; outside: night-order]
3. A Steward created mid-game is a fresh instance and is told once, that night. [E5, L12; outside: night-order]
4. Which good player is the Storyteller's choice. [E6; outside: storyteller]
5. A player who registers as good without being good (a Spy) may be the one shown. [outside: registration]
6. Nothing is told after the first telling. [L12, R10]

## Outside the theory

- **registration**: a Spy shown as good.
- **alignment**: good.
- **night-order**: that a start-knowing telling waits for the holder's call on its first night.
- **storyteller**: which good player.
