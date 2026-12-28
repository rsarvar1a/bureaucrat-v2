# Proposition 43: A preached Boffin is freed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Boffin has given the Demon the Dreamer's ability. A Preacher chooses the Boffin. The next night the Poisoner poisons the Preacher, until dusk.

## Questions

1. While the Boffin is preached, does the Demon have the Dreamer ability, sleeping?
2. When the Preacher is poisoned and the Boffin's ability returns, does the Demon get the Dreamer ability back?
3. And when the poison ends?

## Candidate answers

- **The same ability comes back.** As when a Boffin is poisoned and then sober (Proposition 1).
- **The Dreamer ability is gone when the Boffin is preached; the returning Boffin gives an ability chosen afresh; that one is gone in turn when the Preacher is sober.** *(Proved. It is what the ruling of Proposition 42 commits to: were the old gift to return, the Demon preaching its own Boffin would go round or stick.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `bof` | Boffin | Bo | token | printed |
| `dre` | Dreamer | Dem | `bof` | bound |
| `prc` | Preacher | Pre | token | printed |
| `poi` | Poisoner | Po | token | printed |
| `g2` | a good ability g′ not in play | Dem | `bof` | bound, created at `t2` |
| `M` | removal of Bo | | `prc` | no expiry |
| `Q` | droison of Pre | | `poi` | dusk |

**Hypotheses**

- H1. Dem is the Demon, Bo the Boffin, Pre the Preacher, Po the Poisoner; all are alive throughout. No field is live at `t0`, and all four instances are functional.
- H2. At `t1`, by night, `prc` is called and Pre chooses Bo, who registers as a Minion.
- H3. At `t2`, the next night, Po chooses Pre: `Q` is created. At `t3`, `Q` expires. No other field is created.

**Claim.** `Active(t1) = {M}`: `bof` is a husk and `dre` is gone. `Active(t2) = {Q}`: `bof` is functional and Dem holds a fresh `g2`, chosen anew and told to Bo and Dem; `dre` is not back. `Active(t3) = {M}`: `bof` is a husk again and `g2` is gone.

## State at each tick

![t0](../img/43-t0.svg)

![t1](../img/43-t1.svg)

![t2](../img/43-t2.svg)

![t3](../img/43-t3.svg)

## Proof

1. At `t1`, `prc` is judged at `t1 − 1`: functional. `M` is created and Bo is told. `dre` is bound to an instance of Bo's: gone, for good. [P3, P7, A11, A2, A3, H2]
2. `M`'s source is functional, so `{M}` is stable: `Active(t1) = {M}`. Bo is removed and `bof` is a husk: it is not called, and it grants nothing. [A9, A10, A4, A6]
3. At `t2`, `Q` is created by a functional `poi`. With `Q` in force `prc` is suspended, and `M` holds nothing of `Q`'s down, so nothing sustains `M`: it is flipped out. `Active(t2) = {Q}`. [A5, A9, A10, H3]
4. Bo is no longer removed: `bof` is functional, the same instance. Its gift is gone, so the grant is owed and made: `g2`, chosen anew, and Bo and Dem are told. `dre` stays gone. [A4, L41, P5d, P6a, L40, A3]
5. At `t3`, `Q` expires. `M` is live, out of force, and its source functions: it is flipped in. `Active(t3) = {M}`. [A7, A9, A10]
6. `M` has returned to force: Bo is removed, `bof` is a husk, and `g2`, bound to it, is gone. [A11, A2, A3] ∎

**Remark.** Each time the Boffin's ability returns, the Demon is given a newly chosen one. That is the Boffin's doing, not the Preacher's: a "has" gives a bound gift, and a bound gift does not outlive the removal of what gives it. A Minion with a once-per-game ability in the Boffin's place simply has the same ability back, used if it was used (L41). A poisoned Boffin is different again (Proposition 1): poison suspends, the gift sleeps, and the same one wakes.
