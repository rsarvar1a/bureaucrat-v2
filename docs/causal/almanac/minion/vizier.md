---
id: vizier
name: Vizier
type: minion
ability: "On your first day, all players are told you are the Vizier. You cannot die during the day. After a vote is tallied, you may publicly choose to execute the nominee: if a good player voted, they are executed immediately."
flags: [standing, public]
outside: [public, protection, voting, alignment, death, jinx]
---

# Vizier

## Official ability

> All players know you are the Vizier. You cannot die during the day. If good voted, you may choose to execute immediately.

## Formal ability

> On your first day, all players are told you are the Vizier. You cannot die during the day. After a vote is tallied, you may publicly choose to execute the nominee: if a good player voted, they are executed immediately.

- **"On your first day, all players are told"**: "all players know", as an announcement and its time.
- **"After a vote is tallied, you may publicly choose"**: when the choice is open and that it is made aloud.
- **"if a good player voted"**: the test is on that vote. If no good player voted, the choice does nothing.

## Instance

- Flags: `standing`, `public`.
- Standing: `field protected(holder(x)) [x, none]`, in force by day.
- On the choice after a tally in which a good player voted: `Execute(nominee)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (announced when the first night ends) | `Tell(every player, holder(x), "is the Vizier")`. | None. |
| `day`, after each tally | The holder declares the nominee executed, or does not. | If a good player voted: `Execute(nominee)`; no more nominations today. |
| `standing` | None. | The holder cannot die during the day. |

## Experiential

Never woken. Named to everyone as the Vizier at the first dawn. After any tally, may declare the nominee executed. Whether anything follows is public.

## Almanac

1. On the first day all players learn that a Vizier is in play and which player it is. [outside: public]
2. During the day the Vizier cannot die by any means. [outside: protection]
3. After a tally, if the Vizier chooses to execute the nominee and at least one good player voted, the nominee is executed at once and dies. It is the day's one execution: no more nominations or votes. [outside: voting, death]
4. If no good player voted, the choice does nothing. [outside: voting, alignment]
5. The tally need not reach half the living players, and another player may have more votes. [outside: voting]
6. The Vizier need not force an execution. [domain of the choice includes not choosing]
7. An executed Vizier does not die; the Vizier can die at night. [outside: protection]

## Outside the theory

- **public**: the announcement; a choice made aloud whose result everyone sees.
- **protection**: not dying by day.
- **voting**: votes, tallies, who voted, immediate execution.
- **alignment**: whether a voter is good.
- **death**: death by execution.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alsaahir: The Storyteller doesn't declare the Vizier is in play. [outside: jinx]
- Courtier: If the Vizier loses their ability, they learn this, and cannot die during the day. [outside: jinx]
- Fearmonger: The Vizier wakes with the Fearmonger, learns who they choose and cannot choose to immediately execute that player. [outside: jinx]
- Investigator: The Storyteller doesn't declare the Vizier is in play. [outside: jinx]
- Lil' Monsta: If the Vizier is babysitting Lil' Monsta, they die when executed. [outside: jinx]
- Magician: If the Vizier is in play, the Magician has no ability but is immune to the Vizier's ability. [outside: jinx]
- Politician: The Politician might register as evil to the Vizier. [outside: jinx]
- Preacher: If the Vizier loses their ability, they learn this, and cannot die during the day. [outside: jinx]
- Zealot: The Zealot might register as evil to the Vizier. [outside: jinx]
