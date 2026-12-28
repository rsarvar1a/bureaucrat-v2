---
id: acrobat
name: Acrobat
type: townsfolk
ability: "Each night except the first, choose a player: if they are drunk or poisoned then, or at any later time before dawn, you die."
flags: []
outside: [death, night-order, registration, other]
---

# Acrobat

## Official ability

> Each night*, choose a player: if they are or become drunk or poisoned tonight, you die.

## Formal ability

> Each night except the first, choose a player: if they are drunk or poisoned then, or at any later time before dawn, you die.

- **"Each night except the first"**: the asterisk, written out.
- **"then, or at any later time before dawn"**: "are or become … tonight" is a watch from the choice until dawn.

## Instance

- Flags: none.
- On the choice of p: `field watched(p) [x, dawn]`. While it is in force with `Droisoned(p)`: `Kill(holder(x), x)`, a standing clause, read of the saturated state only (theory E2).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `field watched(p) [x, dawn]`; while it is in force, if `Droisoned(p)`: `Kill(holder(x), x)`, read where each step comes to rest (E2). |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table (alive or dead, themself allowed). Told nothing. A droisoned Acrobat chooses in the same way and does not die from the choice (P3).

## Almanac

1. If the chosen player is sober and healthy, nothing happens; if they are drunk or poisoned, the Acrobat dies. [A8, P3; outside: death]
2. A droisoned Acrobat cannot die to their own ability. [P3]
3. The domain of the ask is any player, alive or dead, the holder included. [experiential]
4. If the chosen player is sober when chosen and becomes drunk or poisoned later that night, the Acrobat dies when that step has come to rest, if the Acrobat's own ability functions there. [E2, L46; outside: night-order]
5. The Acrobat is not told whether the chosen player was drunk, poisoned or both: the protocol has no `Tell`. [experiential]
6. The Drunk registers as drunk to the Acrobat. [outside: registration]

## Outside the theory

- **death**: the Acrobat's death by their own ability.
- **night-order**: "tonight": the window from the choice to dawn.
- **registration**: the Drunk character counting as drunk; the theory has droison only as a field.
- **other**: an effect that waits on a later state: the theory judges an occasion at one tick (P2) and has no condition watched over a window.
