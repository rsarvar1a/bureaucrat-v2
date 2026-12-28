---
id: wraith
name: Wraith
type: minion
ability: "While this ability functions: at night, you may open your eyes whenever you choose, and each time another evil player is woken, you are woken with them."
flags: [standing]
outside: [night-order, alignment, madness, death, other, jinx]
---

# Wraith

## Official ability

> You may choose to open your eyes at night. You wake when other evil players do.

## Formal ability

> While this ability functions: at night, you may open your eyes whenever you choose, and each time another evil player is woken, you are woken with them.

- **"While this ability functions"**: both halves are standing permissions, and stop when the Wraith is dead or droisoned.
- **"each time another evil player is woken, you are woken with them"**: "you wake when other evil players do", as something the Storyteller does.

## Instance

- Flags: `standing`.
- Standing: a permission for holder(x) to look at night.
- For every `Wake(q)` of another evil player q: `Wake(holder(x))` first, and put to sleep with q.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing`, each `Wake` of another evil player at night | `Wake`. | The holder may have their eyes open at any time in the night. |

## Experiential

Each night: woken each time another evil player is, and put to sleep when they are. Asked nothing and told nothing by the Storyteller.

By the almanac a droisoned Wraith is not shown this: they are told "you may not open your eyes tonight" (one fixed sentence) and are not woken with the evil players. That is the opposite of R9.

## Almanac

1. The Wraith may open their eyes at any point in the night, for as long as they like, fully or a little, and may close them at any time. [outside: other]
2. The Storyteller wakes the Wraith whenever another evil player is woken: for a Demon's kill, an evil Traveller's ability, a Cult Leader learning they are evil. The Wraith is woken first and put to sleep with them. [outside: night-order, alignment]
3. Players with their eyes open at the same time may communicate. [outside: other]
4. A good player seeing the Wraith with eyes open has no effect on the game. [no rule applies]
5. A dead Wraith may not open their eyes. [A4, A6]
6. A droisoned Wraith is told by the Storyteller that they may not open their eyes that night. [conflict: R9, L5]
7. A living Wraith without their ability is not woken when other evil players are. [conflict: R9, P1]
8. Optional rule: once per game, a player who is mad that they are the Wraith dies. [outside: madness, death]

## Outside the theory

- **night-order**: waking alongside another ability's call.
- **alignment**: which players are evil.
- **madness**: the optional rule.
- **death**: the optional rule.
- **other**: a permission about what a player does with their own eyes, and what they then see: `View` (theory 8) is only the events addressed to a player, so a Wraith's view of other players' wakes has no place in it.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: An Alchemist-Wraith has no Wraith ability & a Wraith is in play. After each execution, a living Alchemist-Wraith may publicly guess a living player as the Wraith. If correct, the Demon must choose the Wraith tonight. [outside: jinx]
- Magician: After each execution, the living Magician may publicly guess a living player as the Wraith. If correct, the Demon must choose the Wraith tonight. [outside: jinx]
- Plague Doctor: If the Storyteller would gain the Wraith ability, a Minion gains it, and learns this. [outside: jinx]
