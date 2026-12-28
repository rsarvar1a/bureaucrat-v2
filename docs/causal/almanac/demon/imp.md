---
id: imp
name: Imp
type: demon
ability: "Each night except the first, choose a player: they die. If the player you choose is yourself and you die, the Storyteller chooses an alive Minion: they become the Imp."
flags: []
outside: [death, protection, night-order, alignment, storyteller]
---

# Imp

## Official ability

> Each night*, choose a player: they die. If you kill yourself this way, a Minion becomes the Imp.

## Formal ability

> Each night except the first, choose a player: they die. If the player you choose is yourself and you die, the Storyteller chooses an alive Minion: they become the Imp.

- **"Each night except the first"**: the asterisk, written out.
- **"and you die"**: the passing happens only if the death does. An Imp who chooses themself while protected does not die and nothing passes.
- **"the Storyteller chooses an alive Minion"**: who chooses, and from whom.
- **"they become the Imp"**: a character change (E5), so the Minion's own ability is replaced.

## Instance

- Flags: none.
- On the choice of p: `Die(p)`.
- If p = holder(x) and the death happens: the Storyteller chooses an alive Minion m; `Change(m, Imp)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. Then, if p was holder(x) and died: the Storyteller chooses an alive Minion m; `Change(m, Imp)`; `Tell(m, "you are the Imp")`. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table. Told nothing.

## Almanac

1. The chosen player dies unless something prevents it. [outside: death, protection]
2. Choosing a dead player does nothing. [outside: death]
3. A droisoned Imp chooses as usual and nobody dies. [P1, P3]
4. The passing is judged when the Imp chooses: the Imp ability was functional at the tick before, so the death and the change are both its effect, although the Imp is dead when the change happens. [P2, R1]
5. The new Imp is a fresh printed instance on the Minion's token; the Minion's former ability is replaced and gone, with everything bound or semi-bound to it. [E5, L7]
6. The new Imp keeps their alignment. [outside: alignment]
7. If there is no alive Minion, nobody becomes the Imp. [definition of the choice]
8. Which Minion is the Storyteller's choice. [E6; outside: storyteller]
9. The new Imp does not act that night: the Imp's occasion for the night has been met by the old one. [outside: night-order]

## Outside the theory

- **death**: killing at night; choosing the dead.
- **protection**: a death that is prevented.
- **night-order**: whether the new Imp acts tonight.
- **alignment**: that the new Imp stays evil whatever the Minion was.
- **storyteller**: the choice of Minion.
