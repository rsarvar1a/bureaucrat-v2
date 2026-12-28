# Proposition 14: A poisoned Philosopher chooses

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Philosopher is poisoned when they choose Dreamer. Later the poison ends.

## Questions

1. Is the choice used up?
2. Do they have the Dreamer ability, then or later?
3. Is the real Dreamer drunk?
4. What does the Philosopher experience?

## Candidate answers

- **Not used.** The ability did not work, so the choice can be made again.
- **Used, and it works once sober.** The gain is delayed.
- **Used, and nothing is gained, ever.** While poisoned they are woken and told as a Dreamer would be (a phantom); once sober that stops, they hold no Dreamer ability, and they are not asked again. The real Dreamer is never drunk. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `phi` | Philosopher | Phi | token | printed | |
| `cop` | Dreamer | Phi | `phi` | semi | phantom, created at `t1` |
| `rea` | Dreamer | Rea | token | printed | |

**Hypotheses**

- H1. `character(Phi) = Philosopher`, `character(Rea) = Dreamer`. Both are alive throughout. `phi` and `rea` are created by `t0` and never replaced. `¬spent(phi,t0)`.
- H2. `Droisoned(Phi,t)` at `t0` and `t1`, by a field whose source stays functional. `Droisoned(Rea,t0)` is false.
- H3. At `t1`, the night's call reaches `phi`, and Phi chooses Dreamer.
- H4. At `t2`, that field expires.
- H5. At `t3`, the next night's call reaches the Dreamer ability. No other events.

**Claim.** At `t1`: Phi is woken, asked and chooses; `phi` is spent; `cop` exists as a phantom and presents; no field on Rea is created and `rea` is functional. At `t2`: `phi` is functional and `cop` is still there, presenting. At `t3`: `cop` lapses without being called, and from then on Phi holds no Dreamer ability, is shown nothing as a Dreamer, and cannot choose again.

## State at each tick

![t0](../img/14-t0.svg)

![t1](../img/14-t1.svg)

![t2](../img/14-t2.svg)

![t3](../img/14-t3.svg)

## Proof

**Proof.**

1. `Presents(phi,t0)` and `¬Functional(phi,t0)`. [A2 printed, A4, A6, H1; A5 first disjunct, H2]
2. The occasion `night(phi,1)` is judged at `t0` and runs at `t1`: `Wake(Phi)`, `Ask(Phi)`, `Choose(Phi, Dreamer)`. [P2, P1, step 1, H3]
3. `spent(phi,t1)`. [P1, step 2; the choice is once per game]
4. The effect is not applied: no field is created, and `cop` is created as a phantom, semi-bound to `phi`. [P3, step 1; Philosopher, theory 9]
5. `Instantiated(cop,t1)` and `¬Husk(cop,t1)`, so `Presents(cop,t1)`. [A2 semi, `Instantiated(phi,t1)`; `¬Lapsed(cop,t1)`; A4, H1; A6]
6. `¬Functional(cop,t)` at every tick. [A6, `phantom(cop)`]
7. No droison field targets Rea, so `Functional(rea,t1)`. [A8, step 4; L3, H1]
8. At `t2`, `Droisoned(Phi,t2)` is false. [A7, A10, A8, H4]
9. `Functional(phi,t2)`. [L3, H1, step 8]
10. `Presents(cop,t2)`: no occasion of `cop` has come up since `t1`, so it has not lapsed. [P3, A2, step 5]
11. At `t3` an occasion of `cop` comes up, judged at `t2` with `Functional(phi,t2)`: it does not run, and `Lapsed(cop)` is set. [P3, P2, step 9, H5]
12. `¬Instantiated(cop,t3)`, and at every later tick. [A2, step 11; A3]
13. No instance of the Dreamer ability held by Phi is instantiated from `t3` on: `cop` was the only one created. [step 4, step 12]
14. `phi` is spent, so no later occasion of `phi` contains a choice. [step 3, E1] ∎

**Corollary (what Phi can tell, and when).** Phi's view at `t1` is `Wake, Ask, Choose(Dreamer)`, the same as in the run where `phi` was functional (L5). On each night while `phi` stays non-functional `cop` presents, so Phi is woken and asked and told as a Dreamer would be (L5, nesting), with any one good and one evil character of the script as the content (P4, step 6), and no observation of Phi's separates the two runs unless the content told happens to be impossible. From `t3` on Phi is no longer woken as a Dreamer. That silence does separate them: a sober Phi is shown nothing false, and can conclude the gain was empty.

**Remark (sober between calls).** Suppose that between §t2§ and §t3§ Phi is droisoned again (a No Dashii's poison moves onto them when a neighbour's character changes). Then the occasion at §t3§ is judged with §¬Functional(phi)§, so it runs, §cop§ does not lapse, and Phi is told as a Dreamer once more. There were ticks at which Phi was sober, but no call fell in them: nothing Phi could observe marks them, and the pretence is unbroken.
