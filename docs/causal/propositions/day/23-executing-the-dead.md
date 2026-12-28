# Proposition 23: A dead player is executed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A player who died on an earlier night is nominated today, gets enough votes, and is executed. Nobody else is nominated with as many. The Undertaker and the Cannibal are alive and sober.

## Questions

1. Does the Undertaker learn a character tonight?
2. Does the Cannibal gain an ability?
3. Could the town execute somebody else today as well?

## Candidate answers

- **The Undertaker learns the dead player's character.** They were executed.
- **Nothing is learned or gained, and the day's execution is used up.** An execution happened; a death by execution did not. *(Proved.)*

## Formal statement

**Hypotheses**

- H1. `¬alive(q, t)` for every tick of today.
- H2. At `t1`, nominations close with q's nomination as `onBlock`: `Execute(q, t1)`.
- H3. `und` (Undertaker) and `can` (Cannibal) are functional throughout.

**Claim.** `Executed(q, t1)` is recorded; no `Died(·, execution)` is of today. The Undertaker is told nothing; the Cannibal's grant does not change. No other `Execute` happens today by the rule of the day.

## State at each tick

![t0](../img/23-t0.svg)

![t1](../img/23-t1.svg)

![t2](../img/23-t2.svg)

## Proof

1. `Executed(q, t1)` is recorded. [D4, H2]
2. No kill and no death follows it. [L24, D5, H1]
3. The Undertaker's telling is the character of the player with `Died(·, execution)` today, or nothing if there is none: nothing. [Undertaker, theory 9; step 2; P4, H3]
4. The Cannibal's grant is of "the recently killed executee", which reads `Died(·, execution)`: the most recent one is whoever it was before today. [D5, step 2]
5. The rule of the day executes at most once. [D4, step 1] ∎

**Remark.** A living player who is executed and does not die (Proposition 26) leaves the same two records: the execution, and no death.
