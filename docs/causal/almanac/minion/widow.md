---
id: widow
name: Widow
type: minion
ability: "On your first night, you are shown the Grimoire and choose a player: they are poisoned while this ability functions. On that night the Storyteller chooses 1 good player: they are told that a Widow is in play."
flags: []
outside: [night-order, alignment, storyteller, jinx]
---

# Widow

## Official ability

> On your 1st night, look at the Grimoire & choose a player: they are poisoned. 1 good player knows a Widow is in play.

## Formal ability

> On your first night, you are shown the Grimoire and choose a player: they are poisoned while this ability functions. On that night the Storyteller chooses 1 good player: they are told that a Widow is in play.

- **"On your first night"**: the first night the holder has the ability, which may be mid-game.
- **"poisoned while this ability functions"**: a standing poisoning with this ability as its source and no expiry. It lifts while the Widow is dead or droisoned and returns if the Widow recovers.
- **"the Storyteller chooses 1 good player: they are told"**: who picks the player who knows, and that they learn only that a Widow is in play.

## Instance

- Flags: none.
- On the choice of p: `field droison(p) [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called that night) | `Wake`; `Tell` the Grimoire; `Ask` a player; `Choose` p. | `field droison(p) [x, none]`. The Storyteller chooses a good player q: `Wake(q)`; `Tell(q, "a Widow is in play")`. |

## Experiential

On their first night: woken, shown the Grimoire (any Grimoire: a character on the script, an alignment and reminders for each player), asked for a player, answers any player at the table. Never woken again. A droisoned Widow is shown a Grimoire and chooses in the same way, and nobody is poisoned (P1, P3); by P4 the Grimoire shown need not be the true one. The almanac says neither.

## Almanac

1. The Widow acts on their first night only and poisons one player. [L12]
2. That player is poisoned until the Widow dies. [A4, A9]
3. On the same night one good player learns that a Widow is in play, and not who it is or who is poisoned. [effect; `Tell` to a player other than the holder; outside: alignment]
4. The Storyteller chooses that good player. [E6; outside: storyteller]
5. The poisoning has no other end: it lasts the game. [A7: no expiry]
6. A player who becomes the Widow mid-game acts that night, and a good player (a Traveller may be the one) is told that night. [E5, E2, P2; outside: night-order]
7. If the Widow becomes droisoned the player is no longer poisoned; when the Widow is sober again the player is poisoned again. [A9, A10]
8. A Widow droisoned at her place chooses to no effect. The choice is hers, made and judged there: nobody is poisoned by it, then or once she is sober, and she has no delegate to keep it. [P1, P3, R66]

## Outside the theory

- **night-order**: when in the night a newly made Widow acts.
- **alignment**: a good player.
- **storyteller**: which good player is told.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: An Alchemist-Widow has no Widow ability & a Widow is in play. After each execution, a living Alchemist-Widow may publicly guess a living player as the Widow. If correct, the Demon must choose the Widow tonight. [outside: jinx]
- Damsel: If the Widow is (or has been) in play, the Damsel is poisoned. [outside: jinx]
- Heretic: Only 1 jinxed character can be in play. [outside: jinx]
- Magician: When the Widow sees the Grimoire, the Demon and Magician's character tokens are removed. [outside: jinx]
- Poppy Grower: If the Poppy Grower has their ability, the Widow does not see the Grimoire. [outside: jinx]
