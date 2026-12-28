# Proposition 39: A cursed Golem nominates the Witch

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Four players are alive: the Golem, the Witch, the Demon and one other. The Witch cursed the Golem last night. Today the Golem nominates the Witch.

## Questions

1. The Golem's nomination kills the Witch. Is the curse gone before it lands on the Golem?
2. How many players are alive afterwards?

## Candidate answers

- **The Golem lives.** The Witch dies first, and a dead Witch has no curse; or three are left alive, and the Witch has lost the ability.
- **Both die.** Both abilities answer the nomination in its own tick, each judged before it. Two players are left. *(Proved; by ruling.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Flags |
|---|---|---|---|
| `gol` | Golem | Gol | once |
| `wit` | Witch | Wit | its curse lies on Gol until dusk |

**Hypotheses**

- H1. At `t1 − 1` four players are alive, Gol and Wit among them; `gol` and `wit` are functional; `¬spent(gol)`. Wit does not register as a Demon. Nothing protects either or replaces a kill of either.
- H2. At `t1`, `Nominate(Gol, Wit, t1)`.

**Claim.** `Die(Wit, gol, t1)` and `Die(Gol, wit, t1)`. The nomination stands. Two players are alive after `t1`.

## State at each tick

![t0](../img/39-t0.svg)

![t1](../img/39-t1.svg)

## Proof

1. The nomination opens the Golem's occasion and the Witch's, both judged at `t1 − 1`. [D7, P9, P10]
2. At `t1 − 1`, `gol` is functional and unspent; `wit` is functional, with four alive. [H1]
3. Their effects are applied together at `t1`: `Kill(Wit, gol)` and `Kill(Gol, wit)`. Neither depends on the other. [P14, L37; Golem and Witch, theory 9]
4. That `wit` is a husk from `t1`, and that three or fewer are alive from `t1`, are facts of `t1`, not of `t1 − 1`: the curse had already fired. [L20, P11]
5. Neither kill is stopped or replaced: both end in `Die`. [K5, H1]
6. The nomination is recorded and stands. [D1, P14] ∎

**Remark.** What two players alive means for the game is the win condition's business, which is out of scope. The Golem's nomination is spent either way (L11).
