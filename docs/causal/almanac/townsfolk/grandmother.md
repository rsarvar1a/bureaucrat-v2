---
id: grandmother
name: Grandmother
type: townsfolk
ability: "On your first night, you are told 1 good Townsfolk or Outsider player and their character. When the Demon kills that player, you die."
flags: []
outside: [death, alignment, night-order, storyteller, jinx]
trigger: "the Demon killing the grandchild"
sheet: reminder
---

# Grandmother

## Official ability

> You start knowing a good player & their character. If the Demon kills them, you die too.

## Formal ability

> On your first night, you are told 1 good Townsfolk or Outsider player and their character. When the Demon kills that player, you die.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"good Townsfolk or Outsider player"**: the almanac says the Grandchild is a good player who is a Townsfolk or Outsider.
- **"When the Demon kills that player, you die"**: a change with its own occasion; it is an effect, so it needs this ability to be functioning then.

## Instance

- Flags: none. Compound (A13): one delegate, made if x functions when it is made.
- The delegate, at the first-night call: the Storyteller chooses a good Townsfolk or Outsider player p; `field mark(p, grandchild) [delegate, none]`.
- When the Demon kills the player marked: `Die(holder(x))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` a player p and a character c. | None. Truth (P4): p is the player marked, `registersAs(p, c)`, and c is a Townsfolk or Outsider. |
| the delegate's, at the same call | The Storyteller chooses a good player p. | `field mark(p, grandchild)`, whether or not x functions there. |
| death of p, caused by the Demon | None. | `Die(holder(x))`. |

## Experiential

On the first night it has the ability: woken, shown one Townsfolk or Outsider character on the script and pointed to one player. Never woken again; nothing is shown when the second part acts or fails to.

## Almanac

1. The Grandchild is a good player who is a Townsfolk or Outsider; the Grandmother is told the player and the character. [P4]
2. The telling is given when the Grandmother is called during the first night, or during the night the Grandmother is created if that is later. [S4; outside: night-order]
3. No event is addressed to the Grandchild: they do not learn they have a Grandmother. [theory 8]
4. If the Demon kills the Grandchild, `Die(holder(x))`. A Grandchild who dies any other way (execution, another ability at night) causes nothing. [outside: death]
5. The Grandmother's death is applied when the Grandmother is reached in that night's order. [outside: night-order]
6. A Grandmother who is not functional when the Demon kills the Grandchild does not die. [P3]
7. Which good player is the Storyteller's choice. [E6; outside: storyteller]
8. A Grandmother who functions when made and not at her call (poisoned on the first night) may be told any player and character. Her grandchild is marked all the same, and it is that player's death by the Demon that kills her once she functions. [A13, R64]
9. A Grandmother who does not function when made (a drunk player the Pit-Hag makes one) has nobody marked, then or later. Sober afterwards, no death kills her. [A13, R64]

## Outside the theory

- **death**: which ability killed a player ("the Demon kills them"), and a death caused by another death.
- **alignment**: good.
- **night-order**: the first-night call; when in the night the Grandmother dies.
- **storyteller**: which good player.
- **jinx**: the jinxes below.

## Jinxes

- Leviathan: if the Leviathan is in play and the Grandchild dies by execution, evil wins. [outside: jinx]
- Riot: if Riot is in play and the Grandchild dies by execution, evil wins. [outside: jinx]
