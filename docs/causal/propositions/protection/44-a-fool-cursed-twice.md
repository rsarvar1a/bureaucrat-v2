# Proposition 44: A Fool cursed twice

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Witch and an Alchemist with the Witch's ability both choose the Fool on the same night. The next day the Fool, whose ability is unused, nominates.

## Questions

1. Both curses kill at the nomination, in the same moment. Is that one death to escape, or two?
2. Does the Fool live?

## Candidate answers

- **The Fool lives.** Both kills land together, so it is one time of dying, and "the 1st time you die, you don't" covers it. *(Coherent, and what an earlier draft of K1 said. Rejected by ruling, R50.)*
- **The Fool dies.** Two kills arrive and the escape answers one. It is counting, not order. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `wit` | Witch | Wit | token | printed | its curse lies on Foo until dusk |
| `alc` | Alchemist | Alc | token | printed | |
| `wi2` | Witch | Alc | `alc` | bound | its curse lies on Foo until dusk |
| `foo` | Fool | Foo | token | printed | once |

**Hypotheses**

- H1. At `t1 − 1` more than three players are alive; `wit`, `wi2` and `foo` are functional; `¬spent(foo)`; Foo is alive. Nothing protects Foo, and Foo holds no other replacement.
- H2. At `t1`, `Nominate(Foo, q, t1)`, of a player q whose abilities answer nothing.

**Claim.** The nomination stands. `Kill(Foo, wit, t1)` and `Kill(Foo, wi2, t1)`. `spent(foo)`. One of the two ends in `Survived`, whichever the Storyteller chooses, and the other in `Die`: Foo is dead at `t1`.

## State at each tick

![t0](../img/44-t0.svg)

![t1](../img/44-t1.svg)

## Proof

1. The nomination opens the occasion of each curse, judged at `t1 − 1`: both functional. Both kills fall in the tick `t1`, and the nomination stands. [P10, P14, L37, H1, H2]
2. Neither kill is stopped. [K2, K3, H1]
3. They are resolved together, each a time of dying of its own. `foo`'s occasion is judged at `t1 − 1`: functional, unspent. It replaces one kill by nothing, the Storyteller choosing which, and is spent. [K1, K4, P10]
4. The other kill is neither stopped nor replaced: `Die`. [K5, L42] ∎

**Remark.** Had the Fool been protected from one of the two (a Devil's Advocate stops only an execution; nothing here stops a curse), that kill would have been stopped before any escape was asked for, and the escape would have answered the other (L30). Which kill the escape answers changes nothing here. An execution is never one of two such kills: it comes after everything of the day (D4a), so a cursed Fool who nominates the Virgin escapes the curse and dies by the execution (Proposition 38).
