# Proposition 11: An Investigator is revived

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

An Investigator learned their information, died, and is revived by a Professor.

## Questions

1. Does the Investigator learn something again?
2. Is the old information withdrawn?

## Candidate answers

- **Nothing new.** "You start knowing" has happened.
- **Told again.** Revival creates a new instance, and a new instance has its own first occasion. What was told before stays told. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `inv` | Investigator | Inv | token | printed | |
| `in2` | Investigator | Inv | token | printed | created at `t2` |

**Hypotheses**

- H1. `character(Inv) = Investigator`. `inv` is created by `t0`, never replaced before `t2`, and its instantiation trigger has fired.
- H2. No field is live at any tick considered.
- H3. At `t1`, `Die(Inv)`.
- H4. At `t2`, a functional Professor chooses Inv, a Townsfolk: `Revive(Inv)`.

**Claim.** At `t2`, Inv is told new Investigator information, and what Inv was told before remains told.

## State at each tick

![t0](../img/11-t0.svg)

![t1](../img/11-t1.svg)

![t2](../img/11-t2.svg)

## Proof

**Proof.**

1. `Husk(inv,t1)`. [A4, H3; `inv` does not work when dead]
2. The revival is a valid commitment. [P3, H4]
3. `alive(Inv,t2)`, `Replaced(inv,t2)`, and `in2` is created. [E4, step 1]
4. `¬Instantiated(inv,t2)`. [A2, step 3]
5. `Functional(in2,t2)`. [L3, H1, step 3, H2]
6. `in2` is a different instance from `inv`, presents, and has not met its instantiation occasion. [step 3, step 5, A6]
7. The instantiation occasion of `in2` runs: Inv is told two players and a Minion character, truly, since `in2` is functional. [E2, P4, steps 5, 6; Investigator, theory 9]
8. The earlier telling is unchanged. [E1] ∎
