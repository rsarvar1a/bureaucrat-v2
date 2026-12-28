# Proposition 21: The Scarlet Woman catch

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Seven players are alive. The Imp is executed and dies. The Scarlet Woman is alive and sober. The Scarlet Woman's entry on the sheet is in the night that follows.

## Questions

1. When does the Scarlet Woman become the Imp: at the execution, or at their entry that night?
2. If the Scarlet Woman was poisoned at the execution and is sober by night, do they become the Imp then?
3. Who is woken for the Imp's kill tonight?

## Candidate answers

- **At the entry.** That is where the sheet has the Scarlet Woman.
- **At the death.** The change is made in the tick the Demon dies; the entry only tells them. A Scarlet Woman poisoned at that tick has missed it for good. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `imp` | Imp | Imp | token | printed | |
| `sw` | Scarlet Woman | Sca | token | printed | |
| `imp2` | Imp | Sca | token | printed | created at `t1` |

**Hypotheses**

- H1. At `t1 − 1` seven players who are not Travellers are alive; `Functional(sw, t1 − 1)`; no permission to misregister lies on Imp.
- H2. At `t1`, `Die(Imp, execution)`.
- H3. The Scarlet Woman's entry comes up at `t2 > t1`, and the Imp's at `t3 > t2`.

**Claim.** `character(Sca, t1) = Imp`, and `imp2` is created at `t1`. At `t1` Sca is told "you are the Imp", and at `t2` nothing comes up. The occasion at `t3` is `imp2`'s. If instead `¬Functional(sw, t1 − 1)`, then `character(Sca, t) = Scarlet Woman` for every `t ≥ t1` on this account.

## State at each tick

With the Scarlet Woman working:

![t0](../img/21-t0.svg)

![t1](../img/21-t1.svg)

![t2](../img/21-t2.svg)

![t3](../img/21-t3.svg)

Otherwise, with the Scarlet Woman poisoned when the Imp dies:

![b t0](../img/21-b-t0.svg)

![b t1](../img/21-b-t1.svg)

## Proof

1. The Scarlet Woman's occasion is triggered by `Die(q)` with q registering as a Demon. Imp registers truly. It comes up at `t1`. [P9; G3, H1, H2]
2. It is judged at `t1 − 1`: functional, with five or more alive. [P10, H1]
3. `Change(Sca, Imp)` at `t1`: `sw` is replaced, `character(Sca) = Imp`, and `imp2` is created. [P3; E5]
4. The telling is made at that tick too: nothing of the trigger waits for the Scarlet Woman's place on the sheet, which is a reminder. [P11; N4; R78]
5. `Husk(imp, t)` for `t ≥ t1`, so `imp` does not present; `imp2` is functional at `t3 − 1`. The night's occasion is `imp2`'s. [A4, A6; L3; S1]
6. Otherwise: with `¬Functional(sw, t1 − 1)` the effect is not applied and nothing is told; no later state changes that. [P3, L20, L23] ∎

**Remark.** Whether the game has ended between the death and the change is a question for the win condition, which is out of scope. The order here, change in the tick of the death, is what lets "the game continues as if nothing happened" be said at all.
