---
id: shabaloth
name: Shabaloth
type: demon
ability: "Each night except the first, choose 2 players: they die, in the order chosen. Before you choose, the Storyteller may choose one dead player you chose last night: they become alive."
flags: []
outside: [death, protection, storyteller, night-order, public]
---

# Shabaloth

## Official ability

> Each night*, choose 2 players: they die. A dead player you chose last night might be regurgitated.

## Formal ability

> Each night except the first, choose 2 players: they die, in the order chosen. Before you choose, the Storyteller may choose one dead player you chose last night: they become alive.

- **"in the order chosen"**: the two deaths are applied one after the other, so the first can change whether the second happens.
- **"Before you choose"**: the almanac places the regurgitation just before the Shabaloth wakes.
- **"the Storyteller may choose one"**: "might be", with who chooses and how many.
- **"they become alive"**: "regurgitated" is a revival (E4).

## Instance

- Flags: none.
- On the choice of p1 then p2: `Die(p1)`, then `Die(p2)`.
- On a later night, the Storyteller may choose one dead q among last night's p1, p2: `Revive(q)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, before the choice | None. | The Storyteller may choose one dead player q chosen by x last night: `Revive(q)`. |
| `nightAfterFirst` | `Wake`; `Ask` two players, one at a time; `Choose` p1, then p2. | `Die(p1)`. Then `Die(p2)`. |

## Experiential

Each night except the first: woken, asked for two players one at a time, answers any players at the table. Told nothing, and not told of a regurgitation.

## Almanac

1. The Shabaloth chooses two players each night except the first; each dies, in the order chosen. [outside: death]
2. The night after, the Storyteller may choose one of those two who is dead: they become alive. [E4, E6; outside: storyteller]
3. The revived player may be one this ability killed, or one already dead when chosen. [E4]
4. The revived player has a fresh printed instance: a once-per-game choice already used is unspent, and a start-knowing or first-night ability runs again. [E4, P1, R7]
5. The revival happens just before the Shabaloth wakes. The revived player is called later that night if their ability would be; a first-night-only ability is called at once. [outside: night-order]
6. A revived player whose ability is called before the Shabaloth in the night does not act that night. [outside: night-order]
7. At dawn the revival is announced after the deaths, without its cause. [outside: public]
8. A dead Shabaloth revives nobody, itself included: its instance is a husk. [A4, A6]
9. A chosen player who is protected does not die; the other still does. [outside: protection]
10. Because the deaths are in order, a protection that the second chosen player gives the first holds for the first death and ends with the second. [E2; outside: protection]

## Outside the theory

- **death**: two night kills in order.
- **protection**: a prevented death; a protection lost between the two deaths.
- **storyteller**: "might": whether and whom to revive.
- **night-order**: where in the night the revival falls and whether the revived player acts.
- **public**: the dawn announcement.
