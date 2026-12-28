---
id: bigwig
name: Big Wig
type: loric
ability: "When a player is nominated, the nominee chooses any player, alive or dead. Until voting begins, only the chosen player may speak, and they are mad that the nominee is good: if they are not, the Storyteller may choose that they die."
flags: [standing, public]
outside: [fabled, voting, public, madness, storyteller, death]
---

# Big Wig

## Official ability

> Each nominee chooses a player: until voting, only they may speak & they are mad the nominee is good or they might die.

## Formal ability

> When a player is nominated, the nominee chooses any player, alive or dead. Until voting begins, only the chosen player may speak, and they are mad that the nominee is good: if they are not, the Storyteller may choose that they die.

- **"the nominee chooses"**: the choice is the nominated player's, not the holder's, so it is named.
- **"any player, alive or dead"**: the almanac.
- **"the Storyteller may choose that they die"**: "might die": the Storyteller judges the madness and chooses.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- On each nomination, for the chosen q: `field mad(q, "the nominee is good") [x, voting begins]` and `field onlySpeaker(q) [x, voting begins]`.
- If q breaks the madness: at the Storyteller's choice, `Die(q)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onNomination` | `Ask(nominee, a player)`; `Choose(nominee, q)`, in public. `Tell(all, "only q may speak until the vote")`. | q is mad that the nominee is good and is the only player who may speak, until voting begins. If q is not mad enough, the Storyteller may choose `Die(q)`. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Everything is public: each nominee is asked for a player and answers any player at the table, alive or dead; all are told who may speak and when the silence begins. Nobody is told anything in private.

## Almanac

1. A nominated player must choose a player to speak for them, alive or dead. [outside: voting, public]
2. Until voting begins no other player may speak, the nominee included; the Storyteller makes the start of the period clear, and may use the Hell's Librarian to enforce it. [outside: public]
3. If the chosen player is mad that the nominee is evil, or not mad enough that the nominee is good, the Storyteller may choose that they die. [E6; outside: madness, storyteller, death]
4. Madness that the nominee should not be executed may be close enough to count; the Storyteller judges. [outside: madness, storyteller]
5. The chosen player may still vote for the nominee. [outside: voting]
6. Example: the chosen player argues that the nominee is who they claim and that another should be executed; they live. [outside: madness]
7. Example: the chosen player says the nominee is probably a Minion; they die. [outside: madness, death]

## Outside the theory

- **fabled**: a Storyteller-held rule in which another player makes the choice.
- **voting**: nomination as an occasion; the start of voting as an expiry.
- **public**: who may speak.
- **madness**: being mad that a player is good, and what breaks it.
- **storyteller**: judging the madness and choosing the death.
- **death**: death as the penalty.
