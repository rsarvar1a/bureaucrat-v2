# Proposition 3: A Sailor drunks themself

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Sailor chooses a player and the Storyteller decides the Sailor is the one who ends up drunk.

## Questions

1. The Sailor's ability made the Sailor drunk, and a drunk Sailor's ability does not work. Is the Sailor drunk or not?

## Candidate answers

- **Paradox.** The drunkenness undoes its own cause, so it flickers or needs a ruling.
- **Drunk.** A field is not ended by its own consequences. *(Proved; the empty set is shown not to be stable.)*
- **Sober.** The ability is not working, so its field cannot be in force.

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `sai` | Sailor | Sal | token | printed | |

**Hypotheses**

- H1. `character(Sal) = Sailor`. Sal is alive throughout.
- H2. `sai` is created by `t0` and never replaced.
- H3. No field is live at `t0`.
- H4. At `t1`, Sal chooses a player and the Storyteller chooses Sal as the drunk one: field `E = droison(Sal) [sai, dusk]`.

**Claim.** At `t1`, Sal is drunk and `sai` is dormant. The empty set is not stable.

## State at each tick

![t0](../img/03-t0.svg)

![t1](../img/03-t1.svg)

## Proof

**Proof.**

1. `Droisoned(Sal,t0)` is false. [A8, H3]
2. `Functional(sai,t0)`. [L3, H1, H2, step 1]
3. The choice at `t1` is valid. [P3, step 2]
4. `Live(E,t1)`. [A7, H4, `Instantiated(sai,t1)` by A2 printed]
5. Settling at `t1`. `S0 = {E}`. [A10, H3, H4]
   - `Droisoned[S0](Sal)` [A8], so `Suspended[S0](sai)` [A5] and `¬Functional[S0](sai)` [A6]. The first disjunct of A9 fails.
   - `S0 ∖ {E} = ∅`: `Droisoned[∅](Sal)` is false, so `Functional[∅](sai)` [L3]. The self-consequence disjunct of A9 holds.
   - `S0` is stable, so `Active(t1) = {E}`.
6. `Droisoned(Sal,t1)`. [A8, step 5]
7. `Suspended(sai,t1)`, `Instantiated(sai,t1)`: `sai` is dormant. [A5, step 6; A2 printed, H1, H2]
8. `∅` is not stable at `t1`: `E ∉ ∅` but `Functional[∅](sai)`, which violates the second clause of A9. [step 5] ∎
