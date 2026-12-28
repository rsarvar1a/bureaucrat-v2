---
id: marionette
name: Marionette
type: minion
ability: "You are not told you are the Marionette: you are shown a good character and are treated as if you were it and drunk. On the first night, the Demon is told which player you are. [You neighbour the Demon; this token is not in the bag]"
flags: [setup, standing]
outside: [setup, seating, alignment, night-order, storyteller, other, jinx]
---

# Marionette

## Official ability

> You think you are a good character, but you are not. The Demon knows who you are. [You neighbor the Demon]

## Formal ability

> You are not told you are the Marionette: you are shown a good character and are treated as if you were it and drunk. On the first night, the Demon is told which player you are. [You neighbour the Demon; this token is not in the bag]

- **"You are not told … you are shown a good character"**: "you think you are" stated as what the Storyteller does.
- **"treated as if you were it and drunk"**: the almanac's own words. The good ability is presented in full and has no effect; what it tells need not be true.
- **"the Demon is told which player you are"**: "the Demon knows" as a telling.
- **"this token is not in the bag"**: the setup change, with the neighbouring.

## Instance

- Flags: `setup`, `standing`.
- `character(holder(x))` is Marionette from setup. The holder draws a Townsfolk or Outsider token g.
- `new y [g, holder(x), x, semi, phantom]`, not lapsing (theory Y1, Y5).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called on the first night) | None to the holder. | `Wake(the Demon)`; `Tell(the Demon, holder(x), "is the Marionette")`. |
| `standing` | None. | The phantom y of g presents as g would. |

## Experiential

Of its own: nothing. The Marionette is never told its character and is left out of the Minion information step.

Through the phantom: the whole experiential of the good character g, with each `Ask` and `Tell` in g's domains, for the whole game.

## Almanac

1. The Marionette draws a Townsfolk or Outsider token from the bag and is the Marionette. [outside: setup]
2. The Marionette neighbours the Demon, with no player between them. [outside: setup, seating]
3. The Demon is told which player is the Marionette. [P1, P4; `Tell` to a player other than the holder]
4. On the first night the Marionette is not woken to learn the evil players, and the other Minions are not shown the Marionette. [outside: night-order]
5. The good ability the Marionette thinks they have does not work, and the Storyteller presents it as if it did: it is called when the good character would be, and what it tells may be false. [A6, P1, P4, L5a; Y1, Y5]
6. The Marionette registers as evil and as a Minion. [theory 2.1; outside: alignment]
7. The Marionette is not woken by another character's ability when that would show them they are a Minion (Snitch, Preacher, Lil' Monsta, Poppy Grower, Hatter, Damsel). [outside: other]
8. In setup the Marionette token is taken out and a Townsfolk token added. With three Minions another Minion token is also replaced by a Townsfolk, and on the first night a good player is changed into a not-in-play Minion, told so, and is evil. [outside: setup, alignment]
9. The Storyteller chooses a good player neighbouring the Demon to be the Marionette. [E6; outside: seating, storyteller]

## Outside the theory

- **setup**: what goes in the bag, and the extra Minion with three Minions.
- **seating**: neighbouring the Demon.
- **alignment**: registering as evil; a good player made an evil Minion.
- **night-order**: the Minion information step.
- **storyteller**: which neighbour.
- **other**: a phantom that exists by rule under a functioning source (A2 allows a phantom only while its source does not function); a holder who is not told their character; other abilities holding back a wake that would reveal it.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: An Alchemist-Marionette has no Marionette ability & the Marionette is in play. [outside: jinx]
- Balloonist: If the Marionette thinks that they are the Balloonist, an Outsider might have been added during setup. [outside: jinx]
- Huntsman: If the Marionette thinks that they are the Huntsman, the Damsel was added during setup. [outside: jinx]
- Kazali: If there would be a Marionette in play, they enter play after the Demon & must start as their neighbor. [outside: jinx]
- Lil' Monsta: If there would be a Marionette in play, they enter play after the Demon & must start as their neighbor. [outside: jinx]
- Magician: If the Magician is alive, the Demon doesn't know which neighbor is the Marionette. [outside: jinx]
- Mathematician: The Mathematician learns if the Marionette's ability yielded false info or failed to work properly. [outside: jinx]
- Plague Doctor: If the Storyteller would gain the Marionette ability, one of the Demon's good neighbors becomes the Marionette. [outside: jinx]
- Summoner: If there would be a Marionette in play, they enter play after the Demon & must start as their neighbor. [outside: jinx]
