---
id: zealot
name: Zealot
type: outsider
ability: "While 5 or more players are alive, Travellers included, you must vote on every nomination for execution."
flags: [standing]
outside: [voting, travellers]
---

# Zealot

## Official ability

> If there are 5 or more players alive, you must vote for every nomination.

## Formal ability

> While 5 or more players are alive, Travellers included, you must vote on every nomination for execution.

- **"While"**: a standing duty, checked at each nomination.
- **"Travellers included"**: the almanac counts them among the alive.
- **"for execution"**: exiles are not covered.

## Instance

- Flags: `standing`.
- Standing, while 5 or more players are alive: `field mustVote(holder(x)) [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing`, at each nomination | None. | If 5 or more players are alive, the holder must vote. |

## Experiential

Nothing: never woken, asked or told. A droisoned Zealot is shown the same nothing, so cannot tell that the duty has lifted.

## Almanac

1. With 5 or more players alive the Zealot must vote on every nomination; with 4 or fewer they choose. [outside: voting]
2. Travellers count as alive players. [outside: travellers]
3. A dead Zealot votes as any dead player does. [A4, A6]
4. The Zealot need not vote on an exile. [outside: travellers]
5. A Zealot who thinks they may be droisoned must still vote. [outside: voting]
6. Voting is the Zealot's duty; the Storyteller does not monitor it, and not voting on purpose is cheating. [outside: voting]
7. If the Zealot forgets to vote, no vote is counted for them. [outside: voting]
8. The count is read at each nomination: voting on all at 7 and at 5 alive, free at 3. [outside: voting]
9. A dead Zealot may leave their vote token unused for days and spend it when they choose. [A4, A6; outside: voting]

## Outside the theory

- **voting**: a duty to vote that the player keeps on their own, and how votes are counted.
- **travellers**: Travellers counted as alive; exiles exempt.

## Jinxes

- Cannibal: if the Cannibal gains the Zealot ability, the Cannibal is told so. [outside: jinx]
- Legion: the Zealot might register as evil to Legion. [outside: jinx]
- Vizier: the Zealot might register as evil to the Vizier. [outside: jinx]
