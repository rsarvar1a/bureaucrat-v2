# Proposition 38: A cursed Townsfolk nominates the Virgin

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Witch cursed the Washerwoman last night. Today the Washerwoman nominates the Virgin, who has not been nominated before. Everyone is sober, and more than three players are alive.

## Questions

1. Does the Washerwoman die of the curse first, and get executed as a dead player?
2. What does the Undertaker learn tonight?

## Candidate answers

- **Is executed and dies, at once.** Both abilities answer the nomination in the same moment, and the Undertaker learns the Washerwoman. *(An earlier ruling, R46 as first given. Replaced by R51.)*
- **Dies, then is executed dead.** The curse is of the day; the execution is the last thing of the day. Nobody died by execution, so the Undertaker learns nothing. *(Proved; by the convention of R51.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Flags |
|---|---|---|---|
| `wit` | Witch | Wit | its curse lies on Was until dusk |
| `was` | Washerwoman | Was | |
| `vir` | Virgin | Vir | once |
| `und` | Undertaker | Und | |

**Hypotheses**

- H1. At `t1 − 1` more than three players are alive; `wit` and `vir` are functional; `¬spent(vir)`; Was is alive. No permission to misregister lies on Was, and nothing protects Was or replaces a kill of Was.
- H2. At `t1`, `Nominate(Was, Vir, t1)`; no `Nominated(·, Vir)` precedes it.
- H3. The Undertaker's entry comes up at `t2 > t1`, that night; `Functional(und, t2 − 1)`.

**Claim.** `Nominated(Was, Vir, t1)` stands, `Died(Was, wit, t1)`, and nominations close at `t1`. At the boundary, `Executed(Was, t1 + 1)` with no kill: there is no `Died(·, execution)` today. The Undertaker is told nothing.

## State at each tick

![t0](../img/38-t0.svg)

![t1](../img/38-t1.svg)

![t1+1](../img/38-t1p1.svg)

![t2](../img/38-t2.svg)

## Proof

1. The nomination is recorded. [D1, E1]
2. It opens the Virgin's occasion and the Witch's, both judged at `t1 − 1`: both functional. [D7, P9, P10, H1]
3. Their effects are applied at `t1`; neither sees the other's. [P14, L37]
4. The Witch's: `Kill(Was, wit, t1)`, neither stopped nor replaced: `Died(Was, wit, t1)`. [Witch, theory 9; K1, K5, H1]
5. The Virgin's: Was registered as a Townsfolk, so Was is the day's execution and nominations close. The execution is not of this tick: it falls at the boundary, `t1 + 1`. [Virgin, theory 9; G3; D4, D4a]
6. At `t1 + 1`, `Execute(Was)` is recorded. Was was dead at `t1`, so no kill follows: no `Died(Was, execution)`. [D5, L38, L24]
7. The Undertaker's telling is the character of the player with `Died(·, execution)` today: there is none. [Undertaker, theory 9; D6; P4, H3] ∎

**Remark (the same order, other players).** The Devil's Advocate changes nothing here: the curse kills, and a dead player's execution kills nobody whether or not it was protected. A cursed Fool who nominates the Virgin meets the curse first, and the escape answers it; the execution comes after, with nothing left to answer it, so the Fool dies by execution and the Undertaker learns the Fool (L43). Nothing is left to the Storyteller in either case, which is what the convention is for. Two curses on one nominator are still two kills in one moment (Proposition 44), and a cursed Golem and the Witch still die together (Proposition 39): no execution is involved.
