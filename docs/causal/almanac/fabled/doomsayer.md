---
id: doomsayer
name: Doomsayer
type: fabled
ability: "While 4 or more players are alive, each alive player may, once per game, by day, publicly use this ability: the Storyteller chooses an alive player of the same alignment as them, and that player dies."
flags: [once, public]
outside: [fabled, public, death, alignment, registration, storyteller, travellers, win]
---

# Doomsayer

## Official ability

> If 4 or more players live, each living player may publicly choose (once per game) that a player of their own alignment dies.

## Formal ability

> While 4 or more players are alive, each alive player may, once per game, by day, publicly use this ability: the Storyteller chooses an alive player of the same alignment as them, and that player dies.

- **"by day"**: the almanac: it is declared at any time during the day.
- **"the Storyteller chooses an alive player"**: the official "a player of their own alignment dies" does not say who picks; the almanac says the Storyteller, among alive players.
- **"once per game"**: once for each player, not once for the ability.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `once` (per player), `public`.
- On a use by p: the Storyteller chooses an alive q who registers as p's alignment; `Die(q)`.
- `usedDoomsayer(p)`: a monotone record per player. `spent(x)` is per instance and cannot hold it.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, on a public declaration by an alive p with `¬usedDoomsayer(p)`, while 4 or more players are alive | `Choose(p, "I use the Doomsayer ability")`, in public. | `usedDoomsayer(p)` is set. The Storyteller chooses an alive q of p's alignment; `Die(q)`. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Nobody is woken, asked or told anything in private. A player declares in public; all players see who dies. A droisoned player who uses it is not using an ability of their own: x is the Storyteller's and its effect happens (A5).

## Almanac

1. Only an alive player may use it, and each player at most once per game; the player, not the Storyteller, is responsible for remembering. [outside: fabled, public]
2. The Storyteller chooses who dies, and must choose an alive player of the same alignment as the user. [E6; outside: storyteller, alignment, death]
3. With 3 or fewer players alive it cannot be used. [definition of the occasion]
4. The Storyteller may put the Doomsayer in play at any time. [outside: fabled]
5. The Storyteller may choose the Demon, and is advised not to unless the game can continue afterwards. [E6; outside: storyteller, win]
6. Example: a good user (Monk) causes a good player (Washerwoman) to die; later an evil user (Poisoner) causes an evil player (Baron) to die. [outside: alignment, death]
7. Example: a Traveller may use it, and a Traveller may be the one who dies. [outside: travellers]
8. Example: alignment is read by registration, for the user and for the one who dies: a Spy who uses it while registering as good causes a good player to die, and a Spy registering as evil may be chosen when the Demon uses it. [outside: registration]

## Outside the theory

- **fabled**: an ability held by the Storyteller and used by any player; a once-per-game record kept per player.
- **public**: the declaration by day.
- **death**: a death by this ability.
- **alignment**: same alignment as the user.
- **registration**: alignment read by registration.
- **storyteller**: which player dies.
- **travellers**: Travellers using it and dying to it.
- **win**: whether the game can continue if the Demon is chosen.
