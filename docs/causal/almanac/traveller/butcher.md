---
id: butcher
name: Butcher
type: traveller
ability: "Each day, immediately after the first execution of the day, even if the executed player did not die, you may nominate one player, even one already nominated today. Their execution needs votes of at least half the alive players, and need not exceed any earlier tally."
flags: [public]
outside: [voting, death, public, travellers]
---

# Butcher

## Official ability

> Each day, after the 1st execution, you may nominate again.

## Formal ability

> Each day, immediately after the first execution of the day, even if the executed player did not die, you may nominate one player, even one already nominated today. Their execution needs votes of at least half the alive players, and need not exceed any earlier tally.

- **"immediately after the first execution of the day"**: the occasion is the first execution only; a second execution does not open it again, and a day without an execution never opens it.
- **"even if the executed player did not die"**: an execution that kills nobody still counts.
- **"even one already nominated today"**: the nomination is outside the once-a-day limits on nominating and being nominated.
- **"need not exceed any earlier tally"**: the second vote is measured against the threshold alone.

## Instance

- Flags: `public`.
- Creates no instance and no field. Opens one extra nomination (`Nominate(holder(x), q)`, a name of our own).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` (the first of the day, of any player) | The Storyteller may remind holder(x). holder(x) may publicly nominate a player q. | The nomination of q is voted on; q is executed if the tally is at least half the alive players. |

## Experiential

Not woken. Used in public, so its holder is shown nothing in private. After the first execution of each day the holder may name any player at the table. A droisoned holder may still nominate; the theory gives that the declaration is taken (P1) and nothing follows from it (P3). The almanac does not say how the Storyteller presents this to the table.

## Almanac

1. After the first executed player of the day, the Butcher may nominate a player, including one already nominated today, and including when the Butcher has already nominated today. [outside: voting]
2. An execution in which the executed player does not die still opens the ability. [outside: voting, death]
3. The extra nomination needs votes of at least half the alive players and need not exceed the tally of any earlier nomination. [outside: voting]
4. There is no guarantee of a second execution: the players may decline to vote. [outside: voting]
5. If no execution occurs on a day, the ability is not used that day. [definition of the occasion]
6. A second execution does not allow a third nomination. [definition of the occasion]
7. An exile is not an execution and does not open the ability. [outside: travellers]
8. A player the Butcher nominated earlier in the day without an execution resulting may be nominated by the Butcher again after another player is executed. [outside: voting]

## Outside the theory

- **voting**: nominations, tallies, the threshold, the limits on nominating, and executions as a process.
- **death**: an execution without a death.
- **public**: an ability used by declaration in front of the town.
- **travellers**: that an exile is not an execution.
