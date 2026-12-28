---
id: preacher
name: Preacher
type: townsfolk
ability: "Each night, choose a player: if they are a Minion, they are told the Preacher chose them. While this ability functions, each Minion you have chosen while it functioned has no ability."
flags: [standing]
outside: [jinx]
---

# Preacher

## Official ability

> Each night, choose a player: a Minion, if chosen, learns this. All chosen Minions have no ability.

## Formal ability

> Each night, choose a player: if they are a Minion, they are told the Preacher chose them. While this ability functions, each Minion you have chosen while it functioned has no ability.

- **"they are told the Preacher chose them"**: "learns this": the Minion is woken and shown it.
- **"While this ability functions"**: the loss is a standing state sourced by this ability: it lifts while the Preacher is dead or droisoned and returns after.
- **"has no ability"**: a removal, not droison (theory A11): the Minion's ability is as a dead player's. It is not called, and what was bound to it is gone.
- **"chosen while it functioned"**: a choice made while droisoned marks nobody, then or later.

## Instance

- Flags: `standing`.
- On the choice of a Minion p: `field noAbility(p) [x, none]`, a removal (A11).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p. | If p is a Minion: `field noAbility(p) [x, none]`; `Wake(p)`; `Tell(p, "the Preacher chose you")`. |

## Experiential

Each night: woken, asked for a player, answers any player at the table (dead players included). Told nothing. A Minion chosen by a functional Preacher is woken and shown that the Preacher selected them.

## Almanac

1. A Minion the Preacher chooses is woken and told so, and has no ability while the Preacher is alive and not droisoned. [A9, A10; outside: other]
2. Choosing a player who is not a Minion does nothing. [P3]
3. Dead players may be chosen. [P1]
4. A choice made while the Preacher is not functional affects nobody. [P3]
5. If the Preacher becomes droisoned, the chosen Minions have their abilities until the Preacher is sober, then lose them again. [A5, A9, A10]
6. If the Preacher dies, the chosen Minions have their abilities. [A4, A9]
7. A Minion with no ability is not woken to use it. [A11, A6]
8. Every Minion chosen on any night is affected at once. [A7]
9. Whatever was bound to the Minion's ability (the Demon's gift from a Boffin) is gone for good. When the Minion's ability returns, a standing grant of it is made afresh, and may differ. [A11, P5d, L40; Proposition 43]
10. A once-per-game ability that was used is still used when its holder is freed: the Preacher resets nothing. [A11, L41]
11. A Demon who has this ability from the Boffin and chooses the Boffin: the Boffin is told; that Preacher ability is gone and the mark with it, as are its marks on other Minions; the Boffin gives the Demon an ability chosen afresh. [L39, L40; Proposition 42]

## Outside the theory

- **jinx**: the jinxes below.

## Jinxes

- Legion: if the Preacher chooses Legion, Legion keeps their ability, but the Preacher might learn they are Legion. [outside: jinx]
- Summoner: if the living Summoner has no ability, the Storyteller has the Summoner ability. [outside: jinx]
- Vizier: if the Vizier loses their ability, they learn this, and cannot die during the day. [outside: jinx]
