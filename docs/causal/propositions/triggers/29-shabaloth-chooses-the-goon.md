# Proposition 29: A Shabaloth chooses the Gambler, then the Goon

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Shabaloth wakes and chooses two players: first the Gambler, then the Goon. Nobody has chosen the Goon yet tonight. Everyone is sober beforehand.

## Questions

1. Does the Gambler die?
2. Does the Goon die?
3. Had the Shabaloth chosen the Goon first, would the Gambler die?

## Candidate answers

- **Both die.** The Shabaloth was sober when woken.
- **Neither dies.** The Shabaloth is drunk, so the whole waking fails.
- **The Gambler dies and the Goon does not.** Each choice is judged as it is made. Goon first: neither dies. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `sha` | Shabaloth | Sha | token | |
| `goo` | Goon | Goo | token | |
| `e` | droison field on Sha | | `goo` | next dusk |

**Hypotheses**

- H1. Before the waking no field is live; Sha, Goo and Gam are alive; `sha` and `goo` are functional; no protection or replacement applies to Gam or Goo.
- H2. At `t1`, `Choose` by Sha naming Gam. At `t3 > t1 + 1`, `Choose` by Sha naming Goo.
- H3. No earlier `Chose(·, ·, Goo)` is of tonight.

**Claim.** `Die(Gam, sha)` at `t1 + 1`. No kill of Goo is produced. In the variant with the choices in the other order, no kill of either is produced.

## State at each tick

![t1](../img/29-t1.svg)

![t1+1](../img/29-t1p1.svg)

![t3](../img/29-t3.svg)

![t3+1](../img/29-t3p1.svg)

## Proof

1. The effect of the first choice is a step taken at `t1 + 1`, judged at `t1`: `sha` is functional. `Kill(Gam, sha)`, which ends in `Die`. [P13, P3, H1; K5]
2. The choice at `t3` opens the Goon's occasion, judged at `t3 − 1`: functional, and the first tonight. Its effect is applied at `t3`: `e` is created. [D7, P9, P10, H3; Goon, theory 9]
3. `e ∈ Active(t3)`: its source `goo` is functional, and `sha` being held down does not touch `goo`. So `Droisoned(Sha, t3)`. [A9, A8]
4. The effect of the second choice is a step taken at `t3 + 1`, judged at `t3`: `sha` is suspended. No kill is produced. [L28; A5, A6, step 3]
5. Step 1 stands: it was judged before `t3`. [P13]
6. Variant: with the Goon chosen at `t1`, `Droisoned(Sha, t)` from `t1` until dusk, so both effects are judged of a suspended `sha`. [steps 2 to 4; A7 for the expiry] ∎

**Remark.** This is the almanac's Goon ruling, which draft 5 could not give: it judged a waking once, before it began. The Assassin's kill is the exception, and comes out the other way (Proposition 35).
