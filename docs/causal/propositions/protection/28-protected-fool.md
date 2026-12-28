# Proposition 28: A protected Fool is attacked

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Monk protects the Fool, who has not yet used their ability. The Imp attacks the Fool that night. The next night the Monk protects someone else and the Imp attacks the Fool again.

## Questions

1. Is the Fool's one escape used up on the first night?
2. Does the Fool die on the second?

## Candidate answers

- **Used on the first night; dead on the second.** The Fool was attacked and did not die: that was the escape.
- **Not used on the first night; survives the second too.** The Monk stopped the first attack before the Fool's ability had anything to do. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `foo` | Fool (once) | Foo | token | |
| `mon` | Monk | Mon | token | |
| `f` | `protected(Foo, {a Demon's ability})` | | `mon` | dawn |

**Hypotheses**

- H1. Everyone named is alive and functional throughout; `¬spent(foo)` at the start.
- H2. On night 1, `f` is in force when `Kill(Foo, imp, t1)` happens.
- H3. On night 2, no protection lies on Foo when `Kill(Foo, imp, t2)` happens.

**Claim.** `Survived(Foo, imp, t1)` with `¬spent(foo, t1)`. `Survived(Foo, imp, t2)` with `spent(foo, t2)`. Foo is alive after both.

## State at each tick

![t1](../img/28-t1.svg)

![t2](../img/28-t2.svg)

## Proof

1. At `t1` the kill is stopped by `f`. [K2, H2]
2. The Fool's occasion on a kill did not open, so it did not run and `spent(foo)` is not set. [L30]
3. At `t2` the kill is not stopped. The Fool's occasion opens, judged at `t2 − 1`: functional and unspent. [K4, P10, H1, H3, step 2]
4. It replaces the kill by nothing; `spent(foo)` is set. [Fool, theory 9; P1]
5. Foo is alive after both; neither night records a death. [K1; L32] ∎

**Remark.** A third attack with no protection kills the Fool: the occasion has been met (L12) and K5 applies.
