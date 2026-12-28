---
id: huntsman
name: Huntsman
type: townsfolk
ability: "Once per game, at night, choose an alive player: if they are the Damsel, the Storyteller chooses a not-in-play Townsfolk, and they become it. Setup: if no Damsel is in play, the Damsel replaces 1 Townsfolk."
flags: [once, setup]
outside: [setup, storyteller, win, public, other, jinx]
---

# Huntsman

## Official ability

> Once per game, at night, choose a living player: the Damsel, if chosen, becomes a not-in-play Townsfolk. [+the Damsel]

## Formal ability

> Once per game, at night, choose an alive player: if they are the Damsel, the Storyteller chooses a not-in-play Townsfolk, and they become it. Setup: if no Damsel is in play, the Damsel replaces 1 Townsfolk.

- **"the Storyteller chooses a not-in-play Townsfolk"**: who picks the new character.
- **"they become it"**: a character change (E5): the Damsel ability is replaced by the Townsfolk's.
- **"Setup: if no Damsel is in play, the Damsel replaces 1 Townsfolk"**: "[+the Damsel]", with what makes room for it, and no second Damsel.

## Instance

- Flags: `once`, `setup`.
- Setup: if no player is the Damsel, one Townsfolk token is replaced by the Damsel before tokens are drawn.
- On the choice of p: if `registersAs(p, Damsel)`, the Storyteller chooses a not-in-play Townsfolk c; `Change(p, c)`; `Wake(p)`; `Tell(p, "you are c")`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | None. | If the Damsel is not in play: a Townsfolk is removed and the Damsel added. |
| `night`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or an alive player p. | If `registersAs(p, Damsel)`: the Storyteller chooses a not-in-play Townsfolk c; `Change(p, c)`; `Wake(p)`; `Tell(p, "you are c")`. |

## Experiential

Each night until spent: woken, asked, answers no or an alive player. Told nothing, so not told whether the player was the Damsel. After choosing: not woken again. A droisoned Huntsman chooses in the same way; nobody changes, and the choice is spent (P3, L11).

## Almanac

1. The Damsel can be in play without the Huntsman. During setup, if the Huntsman is in play and the Damsel is not, the Damsel is added in place of a Townsfolk; if a Damsel is in play, no second one is added. [outside: setup]
2. If the chosen player is the Damsel, they become a not-in-play Townsfolk at once; the Storyteller chooses which, and the player is told. [E5, E6; outside: storyteller, other]
3. The changed player gains that Townsfolk's ability and loses the Damsel ability: the Damsel instance is replaced and a fresh printed instance is created. [E5]
4. The Huntsman has one guess, made at night. [L11]
5. The Minions have one guess between them, made publicly by day: a right guess of the Damsel wins for evil, and a wrong one uses the guess for all Minions. This is the Damsel's ability, not the Huntsman's. [outside: win, public]
6. If the Damsel is droisoned and the Huntsman is functional, the Damsel still changes: the effect is judged on the Huntsman's instance alone. [P3, A5]
7. A new character with a start-knowing ability is told that night: the fresh instance's `onInstantiation` runs. [E5, E2, P1]
8. If the chosen player is not the Damsel, nothing happens, and the Huntsman is not woken again. [P3, L11]

## Outside the theory

- **setup**: adding the Damsel in place of a Townsfolk.
- **storyteller**: which not-in-play Townsfolk.
- **win**: the Minions' guess of the Damsel.
- **public**: that guess being made in public.
- **other**: a `Tell` to a player who is not the holder, as part of the effect.
- **jinx**: Marionette.

## Jinxes

- Marionette: if the Marionette thinks that they are the Huntsman, the Damsel was added during setup. [outside: jinx]
