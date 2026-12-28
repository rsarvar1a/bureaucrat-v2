# Proposition 8: The Boffin dies; the Demon's Philosopher had gained Heretic

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Boffin gave the Demon the Philosopher ability, and the Demon used it to gain Heretic, an ability that works "even if dead". Then the Boffin dies.

## Questions

1. Does "even if dead" keep the Demon's Heretic ability alive?
2. Is the real Heretic still drunk?

## Candidate answers

- **Kept.** Heretic works even if dead.
- **Lost.** "Even if dead" is about an ability's own holder, and the Demon is alive. The Boffin's death makes the Boffin ability a husk; the Philosopher and Heretic abilities are gone, and the real Heretic sobers. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `bof` | Boffin | Bo | token | printed | |
| `phi` | Philosopher | Dem | `bof` | bound | ignoresOwnDroison |
| `her` | Heretic | Dem | `phi` | semi | worksWhenDead |
| `rea` | Heretic | Rea | token | printed | worksWhenDead |

**Field.** `E = droison(Rea) [phi, none]`.

**Hypotheses**

- H1. `character(Bo) = Boffin`, `character(Rea) = Heretic`. Bo, Dem and Rea are alive at `t0`.
- H2. All four instances are created by `t0` and never replaced. `spent(phi,t0)`.
- H3. `E` is the only live field at `t0`, and `Active(t0) = {E}`.
- H4. At `t1`, `Die(Bo)`. Dem and Rea stay alive.

**Claim.** At `t1`: `bof` is a husk; `phi` and `her` are gone; Rea is sober and `rea` is functional.

## State at each tick

![t0](../img/08-t0.svg)

![t1](../img/08-t1.svg)

## Proof

**Proof.**

1. At `t0`: `Functional(bof)`, `Functional(phi)`, `Functional(her)`. [L3; L4; L2; `Droisoned(Bo)` and `Droisoned(Dem)` false by A8, H3]
2. `alive(Bo,t1)` is false. [E3, H4]
3. `Instantiated(bof,t1)` and `Husk(bof,t1)`. [A2 printed, H1, H2; A4, step 2]
4. `¬Instantiated(phi,t1)`. [A2 bound: requires `¬Husk(bof)`; step 3]
5. `¬Instantiated(her,t1)`. [A2 semi: requires `Instantiated(phi)`; step 4]
6. The flag `worksWhenDead(her)` is not used in step 5. A4 would consult it only if `alive(Dem,t1)` were false, and Dem is alive. [A4, H4]
7. `¬Live(E,t1)`. [A7, step 4]
8. `Active(t1) = ∅`, so `Droisoned(Rea,t1)` is false. [A10, A8]
9. `Functional(rea,t1)`. [L3, H1, H4, step 8] ∎
