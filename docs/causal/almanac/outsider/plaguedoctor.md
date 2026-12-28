---
id: plaguedoctor
name: Plague Doctor
type: outsider
ability: "When you die, the Storyteller chooses a Minion ability: the Storyteller gains it and keeps it for the rest of the game."
flags: []
outside: [night-order, other]
trigger: "its holder's death"
sheet: reminder
---

# Plague Doctor

## Official ability

> When you die, the Storyteller gains a Minion ability.

## Formal ability

> When you die, the Storyteller chooses a Minion ability: the Storyteller gains it and keeps it for the rest of the game.

- **"the Storyteller chooses"**: which Minion ability.
- **"keeps it for the rest of the game"**: the gained ability is unbound, by ruling (R63): nothing that later happens to the Plague Doctor removes it, a change of character or leaving play included. It is the exception to R4, under which a gain is semi-bound.

## Instance

- Flags: none.
- On death: the Storyteller chooses a Minion ability m on the script; `new y [m, Storyteller, x, unbound]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` | None addressed to holder(x). | The Storyteller chooses m. `new y [m, Storyteller, x, unbound]`. From then on the choices of m are the Storyteller's. |

## Experiential

Nothing: the holder is never woken, asked or told. A droisoned Plague Doctor who dies is shown the same nothing.

## Almanac

1. The Storyteller chooses which Minion ability is gained. [E6]
2. The ability is in effect for the rest of the game. [R62, R63; A2 for an unbound instance]
3. Nothing else changes for the Storyteller: not evil, not a player, not a target for other abilities, no vote, no nomination. [theory 1, R62]
4. If the Plague Doctor is droisoned when they die, the Storyteller gains no ability, then or after the Plague Doctor is sober. [P3, R1]
5. The ability gained may be that of a Minion in play: there are then two instances of it. [theory 2.2, identity]
6. When that Minion would act, its choices are made by the Storyteller. [E6; outside: night-order]
7. If the dead Plague Doctor is later made drunk, the Storyteller keeps the ability. [A2, A5: an unbound instance needs nothing of its source; R63]
8. If a player later becomes the character whose ability the Storyteller gained, both abilities are in play. [E5; theory 2.2, identity]

## Outside the theory

- **night-order**: when the Storyteller's ability is called.
- **other**: how the Storyteller makes the choices of the ability they hold.

## Jinxes

Where a jinx gives the ability to a Minion instead of the Storyteller, that Minion's is unbound too, and is kept if the Plague Doctor leaves play. [R63]

- Baron: if the Storyteller would gain the Baron ability, up to two players become Outsiders. [outside: jinx]
- Boomdandy: if the Storyteller would gain the Boomdandy ability, a player becomes the Boomdandy. [outside: jinx]
- Evil Twin: if the Storyteller would gain the Evil Twin ability, a player becomes the Evil Twin. [outside: jinx]
- Fearmonger: if the Storyteller would gain the Fearmonger ability, a Minion gains it and is told. [outside: jinx]
- Goblin: if the Storyteller would gain the Goblin ability, a Minion gains it and is told. [outside: jinx]
- Marionette: if the Storyteller would gain the Marionette ability, one of the Demon's good neighbours becomes the Marionette. [outside: jinx]
- Scarlet Woman: if the Storyteller would gain the Scarlet Woman ability, a Minion gains it and is told. [outside: jinx]
- Spy: if the Storyteller would gain the Spy ability, a Minion gains it and is told. [outside: jinx]
- Wraith: if the Storyteller would gain the Wraith ability, a Minion gains it and is told. [outside: jinx]
