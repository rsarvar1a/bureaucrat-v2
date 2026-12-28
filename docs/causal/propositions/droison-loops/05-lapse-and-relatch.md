# Proposition 5: Lapse and re-latch

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

After the hallmark case, the Poisoner poisons the Alchemist as well, for one night.

## Questions

1. The Alchemist is now droisoned twice over. Which field is in force during the poison, and which after it?
2. Does the Demon's gained ability flicker at either change?

## Candidate answers

- **Both fields stay.** Two causes of the same drunkenness coexist.
- **The Philosopher's field lapses and returns.** With the Alchemist poisoned from outside, the Philosopher's own field has no working source and no self-consequence excuse; when the poison ends it latches again. The Demon's gained ability works throughout. *(Proved.)*

## Formal statement

**Instances.** Those of Proposition 4, plus:

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `poi` | Poisoner | Po | token | printed | |

**Hypotheses**

- H1. The end state of Proposition 4 holds at `t1`: `Active(t1) = {E}`; `alc`, `bof`, `phi` dormant; `al2`, `min` functional.
- H2. `character(Po) = Poisoner`; Po is alive; `poi` is created by `t1` and never replaced. Ana and Dem stay alive.
- H3. At `t2`, Po chooses Ana: field `P = droison(Ana) [poi, dusk]`.
- H4. At `t3`, `P` expires.

**Claim.** `Active(t2) = {P}` and `Active(t3) = {E}`. Ana is droisoned at both ticks. `al2` and `min` are functional at both ticks.

## State at each tick

![t1](../img/05-t1.svg)

![t2](../img/05-t2.svg)

![t3](../img/05-t3.svg)

## Proof

**Proof.**

1. `Functional(poi,t1)`. [L3, H2; `Droisoned(Po,t1)` is false by H1]
2. The choice at `t2` is valid. [P3, step 1]
3. `Live(E,t2)` and `Live(P,t2)`. [A7; `Instantiated(phi,t2)` by A2 bound as in Prop. 4 steps 7 to 9]
4. Settling at `t2`. `S0 = {E, P}`, E older. [A10, H1, H3]
   - `E ∈ S0`: `Droisoned[S0](Ana)`, so suspension passes to `alc`, `bof`, `phi` [A5] and `¬Functional[S0](phi)`.
   - `S0 ∖ {E} = {P}`: `Droisoned(Ana)` still holds through P, so `¬Functional(phi)` by the same chain.
   - `E` violates A9. Remove it: `S1 = {P}`.
   - `E ∉ S1`: `¬Functional[S1](phi)` as above. A9 holds.
   - `P ∈ S1`: `Droisoned[S1](Po)` is false, so `Functional[S1](poi)` [L3]. A9 holds.
   - `Active(t2) = {P}`.
5. `Droisoned(Ana,t2)`; `Droisoned(Dem,t2)` is false. [A8, step 4]
6. `Functional(al2,t2)` and `Functional(min,t2)`. [L2 and L4, step 5, `Instantiated(phi,t2)`]
7. `¬Live(P,t3)`; `Live(E,t3)`. [A7, H4]
8. Settling at `t3`. `S0 = ∅`. [A10, step 4, step 7]
   - `E ∉ S0`: no player is droisoned, so `Functional[∅](phi)` [L3, L4]. `E` violates A9. Add it: `S1 = {E}`.
   - `S1` is stable by the argument of Prop. 4 step 12.
   - `Active(t3) = {E}`.
9. `Droisoned(Ana,t3)`; `Droisoned(Dem,t3)` is false. [A8, step 8]
10. `Functional(al2,t3)` and `Functional(min,t3)`. [L2 and L4, step 9] ∎
