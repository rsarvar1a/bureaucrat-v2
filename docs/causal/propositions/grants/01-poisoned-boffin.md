# Proposition 1: A poisoned Boffin

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Boffin has given the Demon the Dreamer ability. The Poisoner poisons the Boffin for a night, and the poison wears off at dusk.

## Questions

1. While the Boffin is poisoned, does the Demon still have the Dreamer ability?
2. When the poison ends, does the Demon get the same ability back, or a new one?

## Candidate answers

- **Gone, then new.** The gift is removed and granted again, so anything once-only about it would reset.
- **Dormant, then the same.** The gift stays, held down, and resumes as the same instance. *(This is what the theory proves.)*
- **Unaffected.** The Demon's gift ignores droison altogether, including the Boffin's.

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `bof` | Boffin | Bo | token | printed | |
| `dre` | Dreamer | Dem | `bof` | bound | ignoresOwnDroison |
| `poi` | Poisoner | Po | token | printed | |

**Hypotheses**

- H1. `character(Bo) = Boffin`, `character(Po) = Poisoner`. Bo, Dem and Po are alive at every tick considered.
- H2. `bof`, `dre`, `poi` are created by `t0` and never replaced.
- H3. No field is live at `t0`.
- H4. At `t1`, Po chooses Bo: field `P = droison(Bo) [poi, dusk]`.
- H5. At `t2`, `P` expires.

**Claim.** At `t1`, `dre` is dormant. At `t2`, `dre` is functional and is the same instance.

## State at each tick

![t0](../img/01-t0.svg)

![t1](../img/01-t1.svg)

![t2](../img/01-t2.svg)

## Proof

**Proof.**

1. `Droisoned(q,t0)` is false for every player q. [A8, H3]
2. `Functional(bof,t0)` and `Functional(poi,t0)`. [L3, H1, H2, step 1]
3. `Functional(dre,t0)`. [L4, step 2, H1, step 1]
4. The choice at `t1` is a valid commitment. [P3, step 2]
5. `Live(P,t1)`. [A7, H4, `Instantiated(poi,t1)` by L3]
6. Settling at `t1`. `S0 = {P}`. [A10, H3, H4]
   - `P ∈ S0`: `Droisoned[S0](Po)` is false since P targets Bo [A8], so `Functional[S0](poi)` [L3]. A9 holds.
   - `S0` is stable, so `Active(t1) = {P}`.
7. `Droisoned(Bo,t1)`. [A8, step 6]
8. `Suspended(bof,t1)`. [A5 first disjunct, step 7; `bof` is does not ignore its holder's droison]
9. `Suspended(dre,t1)`. [A5 second disjunct, step 8; `dre` is bound to `bof`]
10. `¬Functional(bof,t1)` and `¬Functional(dre,t1)`. [A6, steps 8, 9]
11. `Instantiated(bof,t1)` and `¬Husk(bof,t1)`. [A2 printed, H1, H2; A4, H1]
12. `Instantiated(dre,t1)`. [A2 bound, step 11, H2]
13. `dre` is dormant at `t1`. [steps 10, 12]
14. `¬Live(P,t2)`. [A7, H5]
15. Settling at `t2`. `S0 = ∅` and no field is live, so `Active(t2) = ∅`. [A10, step 14]
16. `Droisoned(Bo,t2)` is false. [A8, step 15]
17. `Functional(bof,t2)`. [L3, H1, H2, step 16]
18. `Functional(dre,t2)`. [L4, step 17, H1, step 16]
19. `dre` was instantiated at `t0`, `t1` and `t2` and was never replaced, so it is one instance throughout. [H2, steps 3, 12, 18] ∎
