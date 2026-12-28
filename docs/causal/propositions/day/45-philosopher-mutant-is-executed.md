# Proposition 45: A Philosopher with the Mutant's ability is executed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Philosopher has chosen the Mutant, so the real Mutant is drunk. All day the real Mutant has been telling the town they are the Mutant, and nothing has come of it. The town executes the Philosopher.

## Questions

1. The real Mutant is sober again. May the Storyteller execute them for what they said while drunk?
2. The day's execution has been used. When can it happen, and does it cost tomorrow's?
3. What does the Undertaker learn?

## Candidate answers

- **Not for that.** The madness happened while the ability was not working; the Mutant would have to break madness again.
- **Tomorrow, as tomorrow's execution.** One execution a day. *(This is what the ruling exists to avoid: it would cost the good team a day.)*
- **At once, or tonight; it is nobody's day's execution; the Undertaker is shown one of the two.** Madness is the player's intent, read as it stands. *(Proved; R52, R53.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `phi` | Philosopher | Phi | token | printed |
| `mu2` | Mutant | Phi | `phi` | semi |
| `mut` | Mutant | Mut | token | printed |
| `und` | Undertaker | Und | token | printed |
| `E` | droison of Mut | | `phi` | no expiry |

**Hypotheses**

- H1. Through day d, `Active = {E}` and no other field is live: `mut` is dormant, `phi` functional. All are alive.
- H2. The Storyteller judges Mut mad about being an Outsider at every tick of day d and of the night after.
- H3. At `t1`, the boundary, `Execute(Phi, t1)`: the day's execution. Nothing stops or replaces its kill.
- H4a. At `t1 + 1`, still before dusk, the Storyteller executes Mut. H4b (the variant). The Storyteller does so at `t2`, a tick of the night. Nothing stops or replaces that kill.
- H5. The Undertaker's entry comes up later that night, with `und` functional at the tick before.

**Claim.** No execution of Mut is possible before `t1`. `Died(Phi, execution, t1)`, and Mut is sober and `mut` functional from `t1`. Under H4a `Died(Mut, execution, t1 + 1)`; under H4b `Died(Mut, execution, t2)`. In both, the execution of day d + 1 is unused, and the Undertaker is told the Philosopher or the Mutant, as the Storyteller chooses.

## State at each tick

H4a, both inside the day:

![a t0](../img/45-a-t0.svg)

![a t1](../img/45-a-t1.svg)

![a t1+1](../img/45-a-t1p1.svg)

![a t2](../img/45-a-t2.svg)

H4b, the Mutant in the night:

![b t0](../img/45-b-t0.svg)

![b t1](../img/45-b-t1.svg)

![b t2](../img/45-b-t2.svg)

![b t3](../img/45-b-t3.svg)

## Proof

1. Through day d `mut` is suspended. Its permission is an effect, and there is none while it does not function: Mut cannot be executed by it, mad or not. [A5, P3, H1, L45]
2. At `t1` the day's execution: Phi was alive at `t1 − 1`, so its kill follows and ends in `Die`. The day is over. [D4, D4a, D5, K5, H3]
3. `phi` is a husk. `E`'s source does not function and nothing sustains it: `Active(t1) = ∅`. Mut is sober and `mut` is functional. [A4, A9, A10, A6]
4. Mut is mad at `t1` (H2), and that is read as it stands: nothing of the day has to be repeated. From the next tick the Storyteller may execute Mut. [D9, L45]
5. Under H4a the Storyteller does so at `t1 + 1`, in the boundary; under H4b at `t2`, in the night. In both it is a further execution, not the day's: Mut was alive, the kill ends in `Die`, and no day's execution is used. [D4b, D5, K5, L44]
6. Two players died by execution of day d (the one at night being of that day). The Undertaker is told the character of one, the Storyteller choosing. [D0, D4b; Undertaker, theory 9; P4, H5] ∎

**Remark.** The two placements differ in one thing: what lasts until dusk is still in force at `t1 + 1` and has ended by `t2`. Had the Philosopher died in the night instead (the Demon's kill), the Mutant would be sober from then and could be executed that night in the same way. Had the Mutant been sober all day, an execution before the town's would have been the day's execution (D4), with nominations over.
