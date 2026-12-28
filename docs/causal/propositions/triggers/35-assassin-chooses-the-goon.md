# Proposition 35: The Assassin chooses the Goon

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Assassin, sober, wakes and chooses the Goon. Nobody has chosen the Goon yet tonight. The Goon is good.

## Questions

1. Does the Goon die?
2. Does the Goon turn evil?
3. Had the Assassin already been drunk (a Courtier chose them), would the Goon die?

## Candidate answers

- **The Goon lives.** Choosing the Goon makes the chooser drunk before their ability takes effect, as it does a Shabaloth (Proposition 29).
- **The Goon dies and turns evil; an Assassin already drunk kills nobody.** Both abilities answer the one choice. The Assassin's kill is decided when the choice is made and nothing the choice sets off can stop it. *(Proved; the official almanac's ruling.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `ass` | Assassin (once) | Ass | token | |
| `goo` | Goon | Goo | token | |
| `e` | droison field on Ass | | `goo` | next dusk |

**Hypotheses**

- H1. Ass and Goo are alive; `goo` is functional; `¬spent(ass)`; Ass is evil and Goo is good. No earlier `Chose(·, ·, Goo)` is of tonight.
- H2a. `Functional(ass, t1 − 1)`. H2b (the variant). A droison field with a functional source that is not `goo` lies on Ass at `t1 − 1`.
- H3. At `t1`, `Choose` by Ass naming Goo.

**Claim.** Under H2a: `Die(Goo, ass)` at `t1 + 1`, and `alignment(Goo) = evil` from `t1`. Under H2b: no kill is produced, and `alignment(Goo) = evil` from `t1`. In both, `spent(ass)`.

## State at each tick

H2a, the Assassin sober when choosing:

![a t0](../img/35-a-t0.svg)

![a t1](../img/35-a-t1.svg)

![a t1+1](../img/35-a-t1p1.svg)

H2b, the Assassin already drunk:

![b t0](../img/35-b-t0.svg)

![b t1](../img/35-b-t1.svg)

![b t1+1](../img/35-b-t1p1.svg)

## Proof

1. The choice opens the Goon's occasion, judged at `t1 − 1`: functional, and the first tonight. Its effect is applied at `t1`: `e` is created and `Turn(Goo, evil)`. It does not read the state of the chooser. [D7, P9, P10, H1; Goon, theory 9]
2. `e ∈ Active(t1)`, so `Droisoned(Ass, t1)` and `ass` is suspended at `t1`. [A9, A8, A5]
3. Under H2a the Assassin's kill overrides, so it is judged with the choice, at `t1 − 1`, where `ass` was functional. `Kill(Goo, ass)` follows at `t1 + 1`, step 2 notwithstanding. [K7, H2a]
4. Nothing stops or replaces it, and Goo is alive: `Die(Goo, ass, t1 + 1)`. [L34; K2, K5]
5. Step 1 stands: the Goon's trigger was settled at `t1`, while Goo lived. Goo is dead and evil. [P11, E1]
6. Under H2b, `ass` was not functional when the choice was judged: no kill is produced. Step 1 holds as before, so Goo lives and is evil. [K7; H2b]
7. The Assassin's occasion ran in both cases, so the once-only choice is spent. [P1, L11] ∎

**Remark (the same overlap, two results).** A Shabaloth and an Assassin each choose the Goon, and in each case the Goon's trigger and the chooser's own effect answer the one choice. The Shabaloth's kill is an ordinary effect, judged after the choice, by which time the Shabaloth is drunk (Proposition 29). The Assassin's is not stopped, because its text says so: the almanac counts the Goon's defence among the reasons a player "could not" die. No general order between the two abilities would give both rulings; the difference is in the Assassin's words. From `t1 + 1` the dead Goon is a husk and `e` is out of force, which changes nothing: the Assassin has nothing left to use.
