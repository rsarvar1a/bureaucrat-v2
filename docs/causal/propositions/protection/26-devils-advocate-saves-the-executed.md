# Proposition 26: The Devil's Advocate's player is executed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Last night the Devil's Advocate chose the Imp. Today the town executes the Imp. The Undertaker is alive and sober.

## Questions

1. Does the Imp die?
2. May the town execute somebody else today?
3. What does the Undertaker learn tonight?
4. What if the Devil's Advocate was poisoned today?

## Candidate answers

- **The execution did not happen.** So the town may try again.
- **The execution happened and the Imp lived.** It is the day's execution; nobody died by it, so the Undertaker learns nothing. *(Proved.)*
- **Poisoned: the Imp dies.** *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `da` | Devil's Advocate | Dev | token | |
| `f` | `protected(Imp, {execution})` | | `da` | next dusk |
| `und` | Undertaker | Und | token | |

**Hypotheses**

- H1. `f` was created last night by a functional `da`.
- H2. At `t1`, by day, `Execute(Imp, t1)`; Imp is alive.
- H3a. `Functional(da, t1)`. H3b (the variant). A droison field with a functional source lies on Dev throughout today.
- H4. No replacement of this kill is in play. `Functional(und)` at its entry tonight.

**Claim.** Under H3a: `Executed(Imp, t1)`, `Survived(Imp, execution)`, no second execution today, and the Undertaker is told nothing. Under H3b: `Died(Imp, execution)`.

## State at each tick

H3a, the Devil's Advocate working:

![a t0](../img/26-a-t0.svg)

![a t1](../img/26-a-t1.svg)

![a t2](../img/26-a-t2.svg)

H3b, the Devil's Advocate poisoned:

![b t0](../img/26-b-t0.svg)

![b t1](../img/26-b-t1.svg)

## Proof

1. `Executed(Imp, t1)` is recorded, and `Kill(Imp, execution)` follows. [D4, D5, H2]
2. Under H3a, `f` is in force: live, and its source functions. [A7, A9, H1]
3. The kill ends in `Survived`. [K2, step 2]
4. No `Died(·, execution)` is of today, so the Undertaker's telling is nothing. [L32; Undertaker, theory 9; P4, H4]
5. The day's execution has happened. [D4, step 1]
6. Under H3b, `f` is out of the active set, so the kill is not stopped; nothing replaces it; `Die(Imp, execution)`. [L29; H4; K5] ∎
