# Proposition 2: A poisoned Philosopher

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Philosopher has gained the Dreamer ability, which made the real Dreamer drunk. The Poisoner then poisons the Philosopher for a night.

## Questions

1. Is the real Dreamer still drunk while the Philosopher is poisoned?
2. Does the Philosopher's gained Dreamer ability work that night?
3. What happens when the poison ends?

## Candidate answers

- **The drunkenness is permanent.** It was caused once and stays.
- **The drunkenness follows the Philosopher ability.** The real Dreamer sobers for the night and is drunk again after. *(Proved.)*
- **The gained ability escapes.** It is semi-bound, so it keeps working while the Philosopher is poisoned. *(Not so: its holder is the poisoned player.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `phi` | Philosopher | Phi | token | printed | |
| `cop` | Dreamer | Phi | `phi` | semi | |
| `rea` | Dreamer | Rea | token | printed | |
| `poi` | Poisoner | Po | token | printed | |

**Field.** `E = droison(Rea) [phi, none]`.

**Hypotheses**

- H1. `character(Phi) = Philosopher`, `character(Rea) = Dreamer`, `character(Po) = Poisoner`. All three are alive throughout.
- H2. All four instances are created by `t0` and never replaced. `spent(phi,t0)`.
- H3. `E` is the only live field at `t0`, and `Active(t0) = {E}`.
- H4. At `t1`, Po chooses Phi: field `P = droison(Phi) [poi, dusk]`.
- H5. At `t2`, `P` expires.

**Claim.** At `t1`: `phi` and `cop` are dormant, Rea is sober and `rea` is functional. At `t2`: `phi` and `cop` are functional, Rea is drunk and `rea` is dormant.

## State at each tick

![t0](../img/02-t0.svg)

![t1](../img/02-t1.svg)

![t2](../img/02-t2.svg)

## Proof

**Proof.**

1. `Droisoned(Rea,t0)`; `Droisoned(Phi,t0)` and `Droisoned(Po,t0)` are false. [A8, H3]
2. `Functional(phi,t0)`, `Functional(poi,t0)`. [L3, H1, H2, step 1]
3. `Functional(cop,t0)`. [L2, `Instantiated(phi,t0)` from step 2, H1, H2, step 1]
4. The choice at `t1` is valid. [P3, step 2]
5. `Live(E,t1)` and `Live(P,t1)`. [A7; `Instantiated(phi,t1)`, `Instantiated(poi,t1)` by A2 printed, H1, H2]
6. Settling at `t1`. `S0 = {E, P}`. [A10, H3, H4]
   - `E ∈ S0`: `Droisoned[S0](Phi)` by P [A8], so `¬Functional[S0](phi)` [L3].
   - `S0 ∖ {E} = {P}`: `Droisoned(Phi)` still holds, so `¬Functional(phi)` there too [L3].
   - `E` violates A9. Remove it: `S1 = {P}`.
   - `E ∉ S1`: `¬Functional[S1](phi)` as above. A9 holds.
   - `P ∈ S1`: `Droisoned[S1](Po)` is false, so `Functional[S1](poi)` [L3]. A9 holds.
   - `S1` is stable, so `Active(t1) = {P}`.
7. `Droisoned(Phi,t1)`; `Droisoned(Rea,t1)` is false. [A8, step 6]
8. `Suspended(phi,t1)` and `Suspended(cop,t1)`. [A5 first disjunct, step 7; both are held by Phi]
9. `Instantiated(phi,t1)`. [A2 printed, H1, H2]
10. `Instantiated(cop,t1)`. [A2 semi, step 9, H2]
11. `phi` and `cop` are dormant at `t1`. [A6, steps 8, 9, 10]
12. `Functional(rea,t1)`. [L3, H1, H2, step 7]
13. `¬Live(P,t2)`; `Live(E,t2)`. [A7, H5, step 9 carried to `t2`]
14. Settling at `t2`. `S0 = ∅`. [A10, steps 6, 13]
    - `E ∉ S0`: `Droisoned[∅](Phi)` is false, so `Functional[∅](phi)` [L3]. `E` violates A9. Add it: `S1 = {E}`.
    - `E ∈ S1`: `Droisoned[S1](Phi)` is false since E targets Rea, so `Functional[S1](phi)` [L3]. A9 holds.
    - `S1` is stable, so `Active(t2) = {E}`.
15. `Droisoned(Rea,t2)`; `Droisoned(Phi,t2)` is false. [A8, step 14]
16. `Functional(phi,t2)` and `Functional(cop,t2)`. [L3; L2]
17. `Suspended(rea,t2)` and `Instantiated(rea,t2)`, so `rea` is dormant. [A5, step 15; A2 printed] ∎
