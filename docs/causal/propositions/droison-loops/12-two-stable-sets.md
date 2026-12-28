# Proposition 12: Two stable sets

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Poisoner and an Alchemist with the Poisoner ability can each poison the other. Two different sequences of events lead to the same tokens and the same live fields.

## Questions

1. If each could be poisoning the other, who is actually poisoned?
2. Can the answer be read off the current state, or does it depend on how the game got there?

## Candidate answers

- **Both.** Each poisons the other. *(Consistent, as a ring of two, but neither history here reaches it: the second to choose is already poisoned.)*
- **Neither.** They cancel.
- **Whichever the history left.** Exactly one is poisoned; both arrangements are consistent, and the game stays in the one it was in. *(Proved: this is why inertia is an axiom and the active set is part of the state.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `poA` | Poisoner | A | token | printed | |
| `alB` | Alchemist | B | token | printed | |
| `poB` | Poisoner | B | `alB` | bound | |
| `cou` | Courtier | C | token | printed | |

**Fields.** `E1 = droison(B) [poA]`, `E2 = droison(A) [poB]`, `Ec = droison(A) [cou]`.

**Hypotheses**

- H1. `character(A) = Poisoner`, `character(B) = Alchemist`, `character(C) = Courtier`. All are alive throughout. All instances are created by `t0` and never replaced.
- H2. No field is live at `t0`.
- H3. Durations are abstracted: a field expires only where stated.

**Claim (i).** When `E1` and `E2` are both live and no other field is, `{E1}`, `{E2}` and `{E1, E2}` are stable, and `∅` is not.

## State at each tick

![h1 t1](../img/12-h1-t1.svg)

![h2 t2](../img/12-h2-t2.svg)

![h2 t3](../img/12-h2-t3.svg)

![h2 t4](../img/12-h2-t4.svg)

## Proof

**Proof of (i).**

1. `S = {E1}`. `Droisoned[S](B)` [A8]; `Suspended[S](alB)` [A5 first disjunct]; `Suspended[S](poB)` [A5]; `¬Functional[S](poB)` [A6]. So `E2 ∉ S` satisfies A9. `Droisoned[S](A)` is false, so `Functional[S](poA)` [L3], and `E1 ∈ S` satisfies A9. Stable.
2. `S = {E2}`. `Droisoned[S](A)` [A8]; `¬Functional[S](poA)` [L3]. So `E1 ∉ S` satisfies A9. `Droisoned[S](B)` is false, so `Functional[S](alB)` [L3] and `Functional[S](poB)` [L4], and `E2 ∈ S` satisfies A9. Stable.
3. `S = ∅`. `Functional[∅](poA)` [L3] while `E1 ∉ S`. A9 is violated.
4. `S = {E1, E2}`. Neither source functions in S. Removing `E1` frees `poB` (step 2) and removing `E2` frees `poA` (step 1), so `HoldsDown(E1, E2)` and `HoldsDown(E2, E1)`: each sustains itself. Stable. [A9, L19] ∎

**Claim (ii).** History 1 ends with `Active = {E1}`. History 2 ends with `Active = {E2}`.

**History 1.** At `t1`, A chooses B. At `t2`, B tries to choose A.

1. `Functional(poA,t0)`. [L3, H1, H2]
2. The choice at `t1` is valid and creates `E1`. [P3, step 1]
3. Settling at `t1`. `S0 = {E1}`; `Droisoned[S0](A)` is false, so `Functional[S0](poA)`. Stable. `Active(t1) = {E1}`. [A10, A9]
4. `Droisoned(B,t1)`, so `Suspended(alB,t1)`, `Suspended(poB,t1)` and `¬Functional(poB,t1)`. [A8, A5, A6]
5. At `t2` B is prompted and chooses A exactly as a working Poisoner would, but the choice has no effect, and `E2` is never created. [P1, P3, step 4]
6. `Active(t2) = {E1}`. [A10] ∎

**History 2.** At `t1`, A chooses B. At `t2`, C chooses the Poisoner character. At `t3`, B chooses A. At `t4`, `Ec` expires.

1. `Active(t1) = {E1}` and `Droisoned(B,t1)`. [History 1, steps 1 to 4]
2. `Functional(cou,t1)`. [L3; `Droisoned(C,t1)` is false]
3. The choice at `t2` is valid and, since `character(A) = Poisoner`, creates `Ec`. [P3, step 2; Courtier, theory 9]
4. Settling at `t2`. `S0 = {E1, Ec}`. [A10]
   - `E1 ∈ S0`: `Droisoned[S0](A)` by `Ec`, so `¬Functional[S0](poA)`. In `S0 ∖ {E1} = {Ec}`, `Droisoned(A)` still holds, so `¬Functional(poA)`. `E1` violates A9. Remove it: `S1 = {Ec}`.
   - `E1 ∉ S1`: `¬Functional[S1](poA)`. A9 holds.
   - `Ec ∈ S1`: `Droisoned[S1](C)` is false, so `Functional[S1](cou)`. A9 holds.
   - `Active(t2) = {Ec}`.
5. `Droisoned(B,t2)` is false, so `Functional(alB,t2)` and `Functional(poB,t2)`. [A8; L3; L4]
6. The choice at `t3` is valid and creates `E2`. [P3, step 5]
7. Settling at `t3`. `S0 = {Ec, E2}`. [A10]
   - `E1 ∉ S0`: `Droisoned[S0](A)`, so `¬Functional[S0](poA)`. A9 holds.
   - `Ec ∈ S0`: `Functional[S0](cou)`. A9 holds.
   - `E2 ∈ S0`: `Droisoned[S0](B)` is false, so `Functional[S0](poB)`. A9 holds.
   - `Active(t3) = {Ec, E2}`.
8. At `t4`, `¬Live(Ec)`. [A7]
9. Settling at `t4`. `S0 = {E2}`, which is stable by Claim (i), step 2. `Active(t4) = {E2}`. [A10]
10. `Droisoned(A,t4)`; `poA` is dormant and `poB` is functional. [A8, A5, A6, L4] ∎

**Remark.** At the end of History 2 the live fields are `{E1, E2}`, and A9 alone admits `{E1}`, `{E2}` and `{E1, E2}`. A10 selects `{E2}` because it is the stable set reached from `Active(t3)`.
