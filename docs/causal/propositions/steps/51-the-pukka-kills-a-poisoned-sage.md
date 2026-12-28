# Proposition 51: The Pukka kills a poisoned Sage

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Last night the Pukka chose the Sage, who has been poisoned since. Tonight the Pukka chooses another player.

## Questions

1. The Sage "dies then becomes healthy". Is the Sage poisoned when their ability fires?
2. Must the two players the Sage is shown include the Pukka?

## Candidate answers

- **The Sage is told the truth.** The poison ends with the death. *(Not the result here, and against the almanac.)*
- **The Sage may be told anything.** The ability is judged just before the death, still poisoned; health comes a round later. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `puk` | Pukka | Puk | token | printed | field `e = droison(Sag) [puk, none]`, from last night |
| `sag` | Sage | Sag | token | printed | on death by the Demon: woken, told two players |

**Hypotheses**

- H1. Before the Pukka's entry tonight: Puk and Sag are alive; Puk is not droisoned, so `puk` is functional and `e` is in force; `sag` is suspended by its own holder's poison, so it presents and does not function. Nothing protects Sag, and Sag holds no working replacement of a kill.
- H2. At the Pukka's entry Puk chooses N, a player other than Sag and Puk whose poisoning changes nothing here.
- H3. No other ability in play names the death of Sag.

**Claim.** The choice is one step and its effect the next. In the effect's step, round 1: `f = droison(N) [puk, none]` is created and `Kill(Sag, puk)` ends in `Die(Sag, puk)`; `sag`'s occasion runs, judged not functional, so Sag is woken and told two players and the content is a free slot. Round 2: `Expired(e)`. Sag ends dead and not droisoned, and the telling stands.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

![c1](../img/51-c1.svg)

![r1](../img/51-r1.svg)

![r2](../img/51-r2.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**The choice** (a step of its own)

1. `Choose(N)` by Puk opens nothing here. Its effect is a step taken after it. [D7, P13, E2, H2]

**The effect, round 1** (copy `c1`; events: the creation of `f`, and `Kill(Sag, puk)`)

2. The effect is judged on `c1`: `puk` functional, applied. `f` is created; `Kill(Sag, puk)` is resolved on `c1`: not stopped, not replaced. `Die(Sag, puk)`. [P13, P3, A8, E2, K2, K4, K5, H1]
3. `Die(Sag, puk)`, of a Demon's instance, opens `sag`'s occasion, judged on `c1`: Sag is droisoned by `e`, so `sag` presents and is not functional. The occasion runs: Sag is woken and told two players. The content is a free slot. [V2, D7, P10, A5, A6, P1, P4, L5]
4. Applied and settled: Sag is dead and `sag` a husk. `f` is in force. `e` is still live and its source functions: in force. [E3, A4, A7, A9]

**The effect, round 2** ("then becomes healthy")

5. The text's "then" starts a new round: `Expired(e)`, so `e` is not live and Sag is not droisoned. Nothing reads it: `sag`'s occasion was judged in step 3, and a trigger that missed has missed. [E2, A7, A8, P10, L20, L23] ∎

## At the table

- The Sage is woken and shown two players, and neither need be the Pukka.
- The poisoned reminder comes off the Sage after the death is resolved, as the almanac tells the Storyteller to do.

## Remarks: what would change the result

- **Nothing in the two models separates here.** It is in this batch to show the rule reproduces print.
- **If "then becomes healthy" were the same round as the death**, the result would still stand: the Sage is judged on the copy, before either.

## From the almanac

- Pukka: "The previously poisoned player dies then becomes healthy."
- Pukka: "Players that the Pukka kills are still poisoned at their time of death… if the Pukka kills the Sage, the Sage may get false information due to being poisoned by the Pukka."
