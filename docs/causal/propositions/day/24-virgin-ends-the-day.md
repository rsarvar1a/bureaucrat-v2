# Proposition 24: A Townsfolk nominates the Virgin

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Late in the day one player already has enough votes to be executed. Then the Washerwoman nominates the Virgin, who has not been nominated before.

## Questions

1. Who is executed today?
2. If the Virgin was poisoned, what happens, and does the Virgin still have their ability afterwards?

## Candidate answers

- **Both.** The Washerwoman at once, and the player with the votes at the end.
- **The Washerwoman only.** That execution is the day's; nominations close with it. *(Proved.)*
- **Poisoned: nothing happens and the ability is kept for later.**
- **Poisoned: nothing happens and the ability is used up.** *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Flags |
|---|---|---|---|
| `vir` | Virgin | Vir | once |
| `was` | Washerwoman | Was | |

**Hypotheses**

- H1. A nomination of r has closed today with `onBlock` naming it.
- H2. At `t1`, `Nominate(Was, Vir, t1)`; no `Nominated(·, Vir)` precedes it; `¬spent(vir, t1 − 1)`. No permission to misregister lies on Was.
- H3a. `Functional(vir, t1 − 1)`. H3b (the variant). `Droisoned(Vir, t1 − 1)`.

**Claim.** Under H3a: nominations close at `t1`, `Execute(Was, t1 + 1)` at the boundary of the day, Was dies by it, and r is not executed today. Under H3b: no execution follows from `vir`, voting on Vir goes on, and `spent(vir, t1)`.

## State at each tick

H3a, the Virgin working:

![a t0](../img/24-a-t0.svg)

![a t1](../img/24-a-t1.svg)

![a t1+1](../img/24-a-t1p1.svg)

H3b, the Virgin poisoned:

![b t0](../img/24-b-t0.svg)

![b t1](../img/24-b-t1.svg)

## Proof

1. The Virgin's occasion is triggered by the nomination: it comes up at `t1`, judged at `t1 − 1`. [P9, D7, P10]
2. In both cases `vir` presents (droisoned by its own holder's field, A6), so the occasion runs: `Met` and `spent(vir)` are set. [P1, L11]
3. Under H3a the effect is applied. Was registers as a Townsfolk. [P3; G3, H2]
4. Was is the day's execution and nominations close at `t1`. Nothing of the day follows: `Execute(Was, t1 + 1)` at the boundary, with `Kill(Was, execution)`, Was being alive at `t1`. [Virgin, theory 9; D4, D4a, D5]
5. No second execution happens by the rule of the day, so r is not executed. [D4, H1]
6. Under H3b the effect is not applied: no execution, and the nomination of Vir stays open to votes. [P3, D2]
7. No later nomination of Vir reopens the occasion: it has been met and the choice is spent. [L12, L11] ∎
