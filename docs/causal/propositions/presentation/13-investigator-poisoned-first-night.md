# Proposition 13: An Investigator poisoned on the first night

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Poisoner poisons the Investigator before the Investigator is called on the first night. The poison ends at dusk.

## Questions

1. Is the poisoned Investigator told anything on the first night?
2. When sober, are they told the truth?

## Candidate answers

- **Nothing, then the truth later.** The ability waits until it works. *(Draft 2 said this.)*
- **Something possibly false, and nothing later.** They are told two players and a Minion character from the script; it need not be true; it is never corrected. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `inv` | Investigator | Inv | token | printed | |
| `poi` | Poisoner | Po | token | printed | |

**Hypotheses**

- H1. `character(Inv) = Investigator`, `character(Po) = Poisoner`. Both are alive throughout. `poi` is created by `t0` and is functional there.
- H2. At `t1`, Po chooses Inv: field `P = droison(Inv) [poi, dusk]`, and `Active(t1) = {P}`.
- H3. At `t2`, the first night's call creates `inv`. (The Poisoner acts before any Townsfolk.)
- H4. At `t3`, `P` expires. No other events.

**Claim.** At `t2` Inv is told two players and a Minion character of the script, with no constraint on their truth. At `t3` `inv` is functional and Inv is told nothing.

## State at each tick

![t1](../img/13-t1.svg)

![t2](../img/13-t2.svg)

![t3](../img/13-t3.svg)

## Proof

**Proof.**

1. `Droisoned(Inv,t2)`. [A8, H2; `P` is live and stays active, since `Functional(poi)` by L3]
2. `Instantiated(inv,t2)` and `¬Husk(inv,t2)`, so `Presents(inv,t2)`. [A2 printed, H1, H3; A4, H1; A6]
3. `Suspended(inv,t2)`, so `¬Functional(inv,t2)`. [A5 first disjunct, step 1; A6]
4. `onInstantiation(inv)` comes up at `t2` and is judged at `t2`. [E2, P2]
5. It runs: `Tell(Inv, two players and a Minion character)` happens and `Met` is set. [P1, step 2]
6. The content is any two other players and any Minion character on the script, true or not. [P4, step 3; Investigator's experiential, theory 9.2]
7. `¬Live(P,t3)`, so `Active(t3) = ∅` and `Droisoned(Inv,t3)` is false. [A7, H4; A10; A8]
8. `Functional(inv,t3)`. [L3, H1, step 7]
9. `onInstantiation(inv)` does not run at `t3`: it has been met. [P1, step 5, E1]
10. No other occasion of `inv` exists, so Inv is told nothing at `t3`. [Investigator, theory 9] ∎

**Remark.** Draft 2 fired the trigger at `t3`, on first functioning, and nothing at `t2`. That contradicts R9 and R10.
