# Proposition 10: That Philosopher is revived

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The dead Philosopher of Proposition 9 is brought back by a Professor.

## Questions

1. Does the player still have the Heretic ability?
2. Can they use the Philosopher ability again?

## Candidate answers

- **Same abilities as before death.** Revival restores the player.
- **A fresh Philosopher.** The husk is replaced by a new instance that has not been used; the gained Heretic ability goes with the old one. *(Proved.)*
- **The Heretic ability survives.** It was functional in death, so revival should spare it. *(It is not itself replaced; it is gone through its source. See open question 1.)*

## Formal statement

**Instances.** Those of Proposition 9, plus:

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `ph2` | Philosopher | Phi | token | printed | created at `t2` |

**Hypotheses**

- H1. The end state of Proposition 9 holds at `t1`.
- H2. At `t2`, a functional Professor chooses Phi, and Phi is a Townsfolk: `Revive(Phi)`. Rea stays alive.

**Claim.** At `t2`: `phi` and `her` are gone; `ph2` is functional and unspent; Rea is sober.

## State at each tick

![t1](../img/10-t1.svg)

![t2](../img/10-t2.svg)

## Proof

**Proof.**

1. The revival is a valid commitment. [P3, H2]
2. The husks held by Phi at `t1` are exactly `{phi}`: `her` is not a husk. [Prop. 9 steps 3, 5]
3. `alive(Phi,t2)`, `Replaced(phi,t2)`, and `ph2` is created. [E4, step 2]
4. `¬Instantiated(phi,t2)`. [A2, step 3]
5. `¬Instantiated(her,t2)`. [A2 semi: requires `Instantiated(phi)`; step 4]
6. `her` was not itself replaced; it is gone only through its source. [steps 2, 5]
7. `¬Live(E,t2)`. [A7, step 4]
8. `Active(t2) = ∅`, so no player is droisoned. [A10, A8]
9. `Functional(ph2,t2)`. [L3, step 3, step 8]
10. `¬spent(ph2,t2)`: `spent` is an attribute of an instance, and `ph2` is new. [theory 2.3, step 3]
11. `Functional(rea,t2)`. [L3, step 8] ∎
