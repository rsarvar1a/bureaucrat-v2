---
id: gunslinger
name: Gunslinger
type: traveller
ability: "Each day, immediately after the first vote for an execution has been tallied, you may publicly choose a player who voted in it: they die. You cannot do this after any later vote that day."
flags: [public]
outside: [voting, death, public, travellers]
---

# Gunslinger

## Official ability

> Each day, after the 1st vote has been tallied, you may choose a player that voted: they die.

## Formal ability

> Each day, immediately after the first vote for an execution has been tallied, you may publicly choose a player who voted in it: they die. You cannot do this after any later vote that day.

- **"the first vote for an execution"**: votes on exiles do not count as the first vote, and their supporters cannot be chosen.
- **"a player who voted in it"**: the choice is among the voters of that one vote.
- **"You cannot do this after any later vote that day"**: used or not, the chance passes with the first vote.

## Instance

- Flags: `public`.
- On the choice of p: `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, after the first tallied vote for an execution | holder(x) may declare; `Ask` a player who voted in it; `Choose` p. | `Die(p)`. |

## Experiential

Not woken. Used in public, so its holder is shown nothing in private. After the first tallied vote for an execution each day the holder may name one player among those who voted in it. A droisoned holder may still choose; the theory gives that the declaration is taken (P1) and nothing follows from it (P3). The almanac does not say how the Storyteller presents this to the table.

## Almanac

1. The use is optional, and it is the Gunslinger who must speak up; the Storyteller may remind a new player. [outside: public]
2. It may be used only immediately after the first vote for an execution of the day; whether or not it is used then, it cannot be used after a later vote that day. [definition of the occasion; outside: voting]
3. The chosen player must have voted in that vote. [outside: voting]
4. The chosen player dies immediately. [outside: death]
5. A vote on an exile is not a vote for an execution: its supporters cannot be chosen, and an exile earlier in the day does not use up the first vote. [outside: travellers]
6. The death of a voter does not change the tally: a nominee who was about to die is still about to die, and the day continues. [outside: voting]
7. A player whose vote counted negatively because of a Thief voted, and may be chosen. [outside: voting]

## Outside the theory

- **voting**: the first vote of a day, who voted, and the tally standing after a voter dies.
- **death**: the kill.
- **public**: an ability used by declaration in front of the town.
- **travellers**: that exile votes are not votes for an execution.
