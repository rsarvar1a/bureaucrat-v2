# Proposition 9: A Philosopher-Heretic dies

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Philosopher gained Heretic, making the real Heretic drunk. The Philosopher dies.

## Questions

1. Does the dead player's gained Heretic ability still work?
2. Is the real Heretic still drunk?

## Candidate answers

- **Both end.** The Philosopher is dead, so everything from that ability stops.
- **The Heretic ability works and the real Heretic sobers.** The Philosopher ability is a husk: it still exists, so its semi-bound child exists, and that child works when dead. But a husk is not functional, so the drunkenness it sources is not in force. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `phi` | Philosopher | Phi | token | printed | |
| `her` | Heretic | Phi | `phi` | semi | worksWhenDead |
| `rea` | Heretic | Rea | token | printed | worksWhenDead |

**Field.** `E = droison(Rea) [phi, none]`.

**Hypotheses**

- H1. `character(Phi) = Philosopher`, `character(Rea) = Heretic`. Both are alive at `t0`.
- H2. All three instances are created by `t0` and never replaced. `spent(phi,t0)`.
- H3. `E` is the only live field at `t0`, and `Active(t0) = {E}`.
- H4. At `t1`, `Die(Phi)`. Phi's character does not change. Rea stays alive.

**Claim.** At `t1`: `phi` is a husk; `her` is functional; Rea is sober and `rea` is functional.

## State at each tick

![t0](../img/09-t0.svg)

![t1](../img/09-t1.svg)

## Proof

**Proof.**

1. `alive(Phi,t1)` is false. [E3, H4]
2. `Instantiated(phi,t1)`. [A2 printed, H1, H2, H4]
3. `Husk(phi,t1)`. [A4, steps 1, 2; `phi` does not work when dead]
4. `Instantiated(her,t1)`. [A2 semi: requires only `Instantiated(phi)`; step 2]
5. `¬Husk(her,t1)`. [A4: `worksWhenDead(her)`]
6. `Live(E,t1)`. [A7, step 2]
7. Settling at `t1`. `S0 = {E}`. [A10, H3]
   - `¬Functional[S0](phi)`, because `Husk(phi)` [A6, step 3].
   - `¬Functional[∅](phi)` for the same reason: `Husk` does not depend on fields [A4].
   - `E` violates A9. Remove it: `S1 = ∅`.
   - `E ∉ S1` and `¬Functional[∅](phi)`. A9 holds.
   - `Active(t1) = ∅`.
8. `Droisoned(Phi,t1)` and `Droisoned(Rea,t1)` are false. [A8, step 7]
9. `¬Suspended(her,t1)`. [A5: first disjunct false by step 8; second disjunct does not apply to a semi-bound instance]
10. `Functional(her,t1)`. [A6, steps 4, 5, 9]
11. `Functional(rea,t1)`. [L3, H1, H4, step 8] ∎
