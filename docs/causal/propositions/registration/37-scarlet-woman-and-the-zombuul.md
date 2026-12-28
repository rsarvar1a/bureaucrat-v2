# Proposition 37: The Zombuul seems to die, and the Scarlet Woman believes it

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Seven players are alive. The Zombuul is executed for the first time: they live, but register as dead. A sober Scarlet Woman is in play.

## Questions

1. Does the Scarlet Woman become the Demon?
2. How many Zombuuls are there afterwards?

## Candidate answers

- **No, one.** The Demon did not die, and the Scarlet Woman's ability names a death.
- **Yes, two.** The Scarlet Woman's ability knows the Zombuul only as they register, and they register as dead. *(Proved; by ruling.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `zom` | Zombuul (its escape once) | Zom | token | printed |
| `sw` | Scarlet Woman | Sca | token | printed |
| `zom2` | Zombuul | Sca | token | printed, created at `t1` |
| `z` | Zom registers as dead | | `zom` | created at `t1` |

**Hypotheses**

- H1. At `t1 − 1` seven players who are not Travellers are alive; `zom` and `sw` are functional; `¬spent(zom)`.
- H2. At `t1`, by day, `Kill(Zom, execution, t1)`. No protection lies on Zom and no other replacement is in play.
- H3. The Scarlet Woman's entry comes up at `t2 > t1`, that night.

**Claim.** `Survived(Zom, execution, t1)` and `alive(Zom)` throughout. `character(Sca, t1) = Zombuul`, and `zom2` is created at `t1`. At `t1` Sca is told "you are the Zombuul", and at `t2` nothing comes up. From `t1` two living players are Zombuuls.

## State at each tick

![t0](../img/37-t0.svg)

![t1](../img/37-t1.svg)

![t2](../img/37-t2.svg)

## Proof

1. The kill is not stopped, and `zom`'s escape answers it, judged at `t1 − 1`: functional and unspent. Zom lives and registers as dead from `t1`. [K4, P10, H1, H2; G7]
2. The Scarlet Woman's occasion names the death of a player registering as a Demon. It opens at `t1` as it would on `Die(Zom)`. [L36; K6]
3. It is judged at `t1 − 1`: functional, with five or more alive. [P10, H1]
4. `Change(Sca, Zombuul)` at `t1`: `sw` is replaced and `zom2` is created, with its own escape unspent. [P3; E5]
5. The telling is made at that tick too; her place on the sheet at `t2` is a reminder. [P11; N4, H3; R78]
6. Zom is alive in truth, so `zom` is no husk and goes on presenting. [A4, G7] ∎

**Remark.** Both Zombuuls read the same day, and its record shows a death, so neither wakes to kill tonight. What the two of them mean for the end of the game is a question for the win condition, which is out of scope. With fewer than five alive the Scarlet Woman's ability does not fire, and nothing else changes: the game goes on because the Zombuul is alive, not because of her.
