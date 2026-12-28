# Proposition 4: The hallmark case

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

An Alchemist has the Boffin ability. That Boffin ability gives the Demon the Philosopher ability. The Demon uses it to choose Alchemist, which makes the real Alchemist drunk, the very player whose ability chain gave the Demon the Philosopher ability in the first place.

## Questions

1. Is the Alchemist drunk?
2. Does the Demon keep the Philosopher ability, and the Alchemist ability gained through it?
3. Is this a loop?

## Candidate answers

- **A loop.** Drunk Alchemist, so no Boffin, so no Philosopher, so no drunkenness, so the Alchemist is sober again, and round it goes.
- **Everything collapses.** The chain is cut and the Demon ends with nothing.
- **It settles.** The Alchemist is drunk; the Alchemist, Boffin and Philosopher abilities are dormant; the Demon's gained Alchemist ability and its Minion ability work. *(Proved: R2 keeps the instances, R8 keeps the field.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `alc` | Alchemist | Ana | token | printed | |
| `bof` | Boffin | Ana | `alc` | bound | |
| `phi` | Philosopher | Dem | `bof` | bound | ignoresOwnDroison |
| `al2` | Alchemist | Dem | `phi` | semi | created at `t1` |
| `min` | Minion ability m | Dem | `al2` | bound | created at `t1` |

**Hypotheses**

- H1. `character(Ana) = Alchemist`. Ana and Dem are alive throughout.
- H2. `alc`, `bof`, `phi` are created by `t0` and never replaced. `¬spent(phi,t0)`.
- H3. No field is live at `t0`.
- H4. At `t1`, Dem uses `phi` to choose Alchemist.

**Claim.** At `t1`: Ana is drunk; `alc`, `bof` and `phi` are dormant; `al2` and `min` are functional; the Demon is told which Minion ability they have.

## State at each tick

![t0](../img/04-t0.svg)

![t1](../img/04-t1.svg)

## Proof

**Proof.**

1. `Droisoned(q,t0)` is false for every q. [A8, H3]
2. `Functional(alc,t0)`. [L3, H1, H2, step 1]
3. `Functional(bof,t0)`. [L4, step 2, H1, step 1]
4. `Functional(phi,t0)`. [L4, step 3, H1, step 1]
5. The choice at `t1` is a valid commitment. [P3, step 4, H2]
6. The commitment sets `spent(phi)`, creates `al2` semi-bound to `phi`, and, since `character(Ana) = Alchemist`, creates field `E = droison(Ana) [phi, none]`. [Philosopher, theory 9; H1]
7. `Instantiated(alc,t1)` and `¬Husk(alc,t1)`. [A2 printed, H1, H2; A4, H1]
8. `Instantiated(bof,t1)` and `¬Husk(bof,t1)`. [A2 bound, step 7; A4, H1]
9. `Instantiated(phi,t1)` and `¬Husk(phi,t1)`. [A2 bound, step 8; A4, H1]
10. `Instantiated(al2,t1)`. [A2 semi, step 9, step 6]
11. `Live(E,t1)`. [A7, step 9]
12. Settling at `t1`. `S0 = {E}`. [A10, H3, step 6]
    - With `S0`: `Droisoned[S0](Ana)` [A8]; `Suspended[S0](alc)` [A5 first disjunct]; `Suspended[S0](bof)` [A5 second disjunct, bound to `alc`]; `Suspended[S0](phi)` [A5 second disjunct, bound to `bof`]; so `¬Functional[S0](phi)` [A6]. The first disjunct of A9 fails.
    - With `S0 ∖ {E} = ∅`: no player is droisoned, so `Functional[∅](phi)` exactly as in steps 2 to 4. The self-consequence disjunct of A9 holds.
    - `S0` is stable, so `Active(t1) = {E}`.
13. `Droisoned(Ana,t1)`; `Droisoned(Dem,t1)` is false. [A8, step 12]
14. `Suspended(alc,t1)`, `Suspended(bof,t1)`, `Suspended(phi,t1)`. [step 12, first bullet]
15. `alc`, `bof`, `phi` are dormant at `t1`. [A6, step 14, steps 7 to 9]
16. `Functional(al2,t1)`. [L2: `Instantiated(phi,t1)` by step 9; not replaced; Dem alive by H1; `¬Droisoned(Dem,t1)` by step 13]
17. `al2` presents and has not met its instantiation occasion, so the occasion runs: the Storyteller chooses a Minion ability m, `min` is created bound to `al2`, and Dem is told which. `al2` is functional, so what Dem is told is true. [E2, P5, P4, step 16; Alchemist, theory 9]
18. `Functional(min,t1)`. [L4, step 16, H1, step 13]
19. No field was created in step 17, and step 12 does not mention `al2` or `min`, so `Active(t1) = {E}` still. [A10] ∎

**Corollary (tick order does not matter here).** Suppose instead the trigger of `al2` were fired before `E` is created. At that point no field is live, so `Functional(al2)` by L2 and the trigger fires as in step 17. After `E` is created, steps 12 to 18 apply unchanged. The end state and what the Demon is told are the same.
