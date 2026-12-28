# Proposition 46: The Butcher nominates after the execution

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Seven players are alive, one of them the Butcher. The town executes the Witch with five votes, and the Witch dies. The Butcher then nominates the Sage, and three players vote.

## Questions

1. The execution has ended the day. Can there be a nomination at all?
2. Three votes is fewer than the five the Witch got. Is the Sage executed?
3. What does the Undertaker learn?

## Candidate answers

- **No nomination: an execution ends the day.**
- **A nomination, but three votes do not beat five.**
- **The Sage is executed.** The Butcher's nomination sits inside the boundary, after the day's execution and before dusk, and needs only the threshold, which is three of six alive. The Undertaker is shown one of the two. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder |
|---|---|---|
| `but` | Butcher | But, a Traveller |
| `und` | Undertaker | Und |

**Hypotheses**

- H1. At `t1`, the boundary, `Execute(Wit, t1)`, the day's execution, with `Died(Wit, execution, t1)`. Six players are alive after it, But and Sag among them.
- H2. `but` is functional throughout. At `t2`, But nominates Sag.
- H3. Three players vote, each with weight 1. The nomination closes at `t3`.
- H4. Nothing stops or replaces a kill of Sag. The Undertaker's entry comes up that night with `und` functional at the tick before.

**Claim.** `Nominated(But, Sag, t2)` is allowed, whatever was nominated earlier today. `tally = 3 = threshold(t3)`: it passes. `Execute(Sag, t3 + 1)` before dusk, and `Died(Sag, execution, t3 + 1)`. No further nomination follows. The Undertaker is told the Witch or the Sage, as the Storyteller chooses.

## State at each tick

![t1](../img/46-t1.svg)

![t2](../img/46-t2.svg)

![t3](../img/46-t3.svg)

![t3+1](../img/46-t3p1.svg)

## Proof

1. The day's execution has happened, so the Butcher's nomination is open to them at the boundary, and D1's once-a-day limits do not bind it. [D4c, H1, H2]
2. It is voted on and closed as any other. The threshold is half of those alive at `t3`, rounded up: three. The tally is three. [D2, D3, D3c, H3]
3. It passes on the threshold alone; the Witch's five votes are not a bar. [D4c]
4. `Execute(Sag, t3 + 1)`, in a tick of its own before dusk; Sag was alive, so the kill follows and ends in `Die`. It is not the day's execution. [D4c, D5, K5, L44, H4]
5. No third nomination follows from the ability. [D4c]
6. Two players died by execution today: the Undertaker is told one, the Storyteller choosing. [D4b; Undertaker, theory 9; P4, H4] ∎

**Remark.** The Butcher may nominate after an execution that killed nobody (a dead player's, or one the Devil's Advocate stopped): what opens the nomination is the execution, not a death. With no execution today there is nothing to follow, and exiles do not count (D8). The convention that every event of the ordinary day comes before the execution still holds: this nomination is not of the ordinary day.
