# Proposition 6: The Alchemist is executed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

After the hallmark case, the Alchemist is executed.

## Questions

1. What becomes of the Boffin ability, the Demon's Philosopher ability, and what the Demon gained through it?

## Candidate answers

- **Dormant.** Death, like droison, only holds abilities down.
- **Gone, all the way down.** The Alchemist's own ability is a husk; a bound child of a husk is gone, and everything below it goes with it, for good. *(Proved.)*
- **The gained ability survives.** It was semi-bound, so it should escape. *(Not so: semi-bound escapes a dormant source, not a gone one.)*

## Formal statement

**Instances.** Those of Proposition 4.

**Hypotheses**

- H1. The end state of Proposition 4 holds at `t1`.
- H2. At `t2`, `Die(Ana)`. Ana's character does not change. Dem stays alive.

**Claim.** At `t2`: `alc` is a husk; `bof`, `phi`, `al2` and `min` are gone, permanently; no field is active.

## State at each tick

![t1](../img/06-t1.svg)

![t2](../img/06-t2.svg)

## Proof

**Proof.**

1. `alive(Ana,t2)` is false. [E3, H2]
2. `Instantiated(alc,t2)`. [A2 printed, H2; not replaced]
3. `Husk(alc,t2)`. [A4, steps 1, 2; `alc` does not work when dead]
4. `¬Instantiated(bof,t2)`. [A2 bound: `SourceSupports` requires `¬Husk(alc)`; step 3]
5. `¬Instantiated(phi,t2)`. [A2 bound: requires `Instantiated(bof)`; step 4]
6. `¬Instantiated(al2,t2)`. [A2 semi: requires `Instantiated(phi)`; step 5]
7. `¬Instantiated(min,t2)`. [A2 bound: requires `Instantiated(al2)`; step 6]
8. Steps 4 to 7 hold at every later tick. [A3]
9. `¬Live(E,t2)`. [A7, step 5]
10. `Active(t2) = ∅`. [A10, step 9; no other field]
11. `¬Functional(alc,t2)`: `alc` is dormant. [A6, step 3] ∎
