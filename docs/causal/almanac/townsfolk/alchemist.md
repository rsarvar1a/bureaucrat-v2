---
id: alchemist
name: Alchemist
type: townsfolk
ability: "You have a Minion ability, bound to this one: the Storyteller chooses which, and on your first night you are told it. When you choose with it, the Storyteller may tell you to choose again, and you must."
flags: []
outside: [storyteller, night-order, alignment, setup, other]
---

# Alchemist

## Official ability

> You have a Minion ability. When using this, the Storyteller may prompt you to choose differently.

## Formal ability

> You have a Minion ability, bound to this one: the Storyteller chooses which, and on your first night you are told it. When you choose with it, the Storyteller may tell you to choose again, and you must.

- **"bound to this one"**: "has" is a standing grant (R3, P5): the Minion ability works only while the Alchemist ability does.
- **"the Storyteller chooses which"**: who chooses. Usually a Minion not in play; an in-play one is allowed.
- **"on your first night you are told it"**: the grant's telling, and when.
- **"may tell you to choose again, and you must"**: the Storyteller may refuse a choice; the refused choice has no effect.

## Instance

- Flags: none.
- `new y [m, holder(x), x, bound]` for the Minion ability m the Storyteller chooses (P5).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | The Storyteller chooses a Minion ability m. `new y [m, holder(x), x, bound]`. `Wake`; `Tell(holder(x), "you have m")`, on the first night. | None. |
| any `Choose` in an occasion of y | The Storyteller may refuse the answer and `Ask` again; the holder must `Choose` again from the same domain. | The effect of y is applied to the last answer only. |

## Experiential

First night: woken, shown "you are" and one Minion character on the script. From then on, the experiential of that Minion ability, with one addition: after any answer the holder may be asked the same question again and must answer from the same domain. A droisoned holder is shown all of this (P5, L5).

## Almanac

1. The ability chosen is usually a not-in-play Minion's and may be an in-play Minion's. [E6; outside: storyteller]
2. The holder is told which ability on the first night. [P5; outside: night-order]
3. `character(holder(x))` stays Alchemist: the holder registers as the Alchemist and as good, and wins and loses with good. [theory 2.1, E5 does not apply; outside: alignment]
4. The holder is not woken for the Minion info step. [outside: other]
5. If m changes the setup, it does so during setup (an Alchemist with the Baron ability adds two Outsiders). [outside: setup]
6. Where m has the holder choose, the Storyteller may tell them to choose differently, and they must; the refused choice has no effect. [outside: storyteller]
7. y is used as its Minion would use it, and is called at night when that Minion would be. [P1; outside: night-order]

## Outside the theory

- **storyteller**: which ability, and when to refuse a choice.
- **night-order**: the first-night telling, and when the granted ability is called.
- **alignment**: that the holder stays good.
- **setup**: a granted ability that changes the setup, which must act before the first night's telling.
- **other**: the Minion info step, which no instance owns.

## Jinxes

- Boffin: an Alchemist with the Boffin ability is not told what ability the Demon has. [theory 9.1, Boffin]
- Marionette: an Alchemist with the Marionette ability has no Marionette ability, and the Marionette is in play. [outside: jinx]
- Mastermind: an Alchemist with the Mastermind ability has no Mastermind ability, and the Mastermind is not in play. [outside: jinx]
- Organ Grinder: if the Alchemist has the Organ Grinder ability, the Organ Grinder is in play; if both are sober, both are drunk. [outside: jinx]
- Spy: an Alchemist with the Spy ability has no Spy ability, and a Spy is in play. After each execution, a living Alchemist-Spy may publicly guess a living player as the Spy; if correct, the Demon must choose the Spy that night. [outside: jinx]
- Summoner: an Alchemist with the Summoner ability gets no bluffs, and chooses which Demon but not which player; if they die before this happens, evil wins. [outside: jinx]
- Widow: as for the Spy, with the Widow. [outside: jinx]
- Wraith: as for the Spy, with the Wraith. [outside: jinx]
