# Proposition 7: A Philosopher becomes the Klutz

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Philosopher who gained Dreamer, and so made the real Dreamer drunk, is turned into the Klutz by a Pit-Hag.

## Questions

1. Does the player keep the gained Dreamer ability?
2. Is the real Dreamer still drunk?

## Candidate answers

- **Kept.** A gain is permanent once made.
- **Lost, and the Dreamer sobers.** The Philosopher ability is replaced; what it gained and the field it sourced go with it. *(Proved.)*

## Formal statement

**Instances.** `phi`, `cop`, `rea` and field `E` as in Proposition 2, plus:

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `klu` | Klutz | Phi | token | printed | created at `t1` |

**Hypotheses**

- H1. The state of Proposition 2 at `t0` holds: `Active(t0) = {E}`, `phi` and `cop` functional, `rea` dormant.
- H2. At `t1`, a functional Pit-Hag makes `Change(Phi, Klutz)`. Phi and Rea stay alive.

**Claim.** At `t1`: `phi` and `cop` are gone; `klu` is functional; Rea is sober and `rea` is functional.

## State at each tick

![t0](../img/07-t0.svg)

![t1](../img/07-t1.svg)

## Proof

**Proof.**

1. The change is a valid commitment. [P3, H2]
2. `Replaced(phi,t1)`, `character(Phi,t1) = Klutz`, and `klu` is created. [E5]
3. `¬Instantiated(phi,t1)`. [A2, step 2]
4. `¬Instantiated(cop,t1)`. [A2 semi: requires `Instantiated(phi)`; step 3]
5. `¬Live(E,t1)`. [A7, step 3]
6. `Active(t1) = ∅`. [A10, step 5]
7. `Droisoned(Rea,t1)` and `Droisoned(Phi,t1)` are false. [A8, step 6]
8. `Functional(klu,t1)`. [L3, step 2, H2, step 7]
9. `Functional(rea,t1)`. [L3, step 7] ∎
