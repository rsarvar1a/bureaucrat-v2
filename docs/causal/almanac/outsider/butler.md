---
id: butler
name: Butler
type: outsider
ability: "Each night, choose a player other than yourself: until the next dusk, you may vote on a nomination only while they have their hand raised or their vote has already been counted."
flags: []
outside: [voting, travellers]
---

# Butler

## Official ability

> Each night, choose a player (not yourself): tomorrow, you may only vote if they are voting too.

## Formal ability

> Each night, choose a player other than yourself: until the next dusk, you may vote on a nomination only while they have their hand raised or their vote has already been counted.

- **"until the next dusk"**: "tomorrow" is the day that follows, ending at its dusk.
- **"while they have their hand raised or their vote has already been counted"**: the almanac's meaning of "voting too".
- **"on a nomination"**: a vote for execution; exiles are not restricted (Almanac 5).

## Instance

- Flags: none.
- On the choice of p: `field master(holder(x), p) [x, next dusk]`, a restriction on the holder's vote.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p ≠ holder(x). | `field master(holder(x), p) [x, next dusk]`. |

## Experiential

Each night: woken, asked for a player, answers any player at the table other than themself, alive or dead. Told nothing. A droisoned Butler chooses as usual (P1); no restriction is in force (P3) and nothing shows them so.

## Almanac

1. The Butler chooses each night, the same player as before or another. [P1]
2. The Butler may raise their hand while the Master's hand is raised to vote or once the Master's vote has been counted. [outside: voting]
3. If the Master's hand is down, or comes down before their vote is counted, the Butler must lower theirs at once. [outside: voting]
4. Keeping to the restriction is the Butler's duty; the Storyteller does not monitor it, and breaking it on purpose is cheating. [outside: voting]
5. A vote to exile is not restricted. [outside: travellers]
6. A dead Master votes only with their vote token; the restriction follows them all the same. [outside: voting]
7. The Butler is never made to vote. [outside: voting]
8. The Butler's vote may be counted before or after the Master's; seats do not matter. [outside: voting]
9. A vote the Butler casts against the restriction is counted anyway. [outside: voting]
10. A dead Butler has no ability and may use their vote token at any time. [A4, A6]
11. The restriction lasts the day after the choice and ends with it. [A7, expiry]

## Outside the theory

- **voting**: raised hands, the order of counting, vote tokens, and a restriction the player keeps on their own vote.
- **travellers**: exile votes are untouched by abilities.

## Jinxes

- Cannibal: if the Cannibal gains the Butler ability, the Cannibal is told so. [outside: jinx]
- Organ Grinder: while the Organ Grinder has votes cast with eyes closed, the Butler may raise their hand, and their vote counts only if their Master voted too. [outside: jinx]
