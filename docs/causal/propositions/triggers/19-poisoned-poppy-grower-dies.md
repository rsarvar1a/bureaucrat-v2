# Proposition 19: A poisoned Poppy Grower is executed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Poisoner poisoned the Poppy Grower last night. Today the Poppy Grower is executed and dies. At dusk the poison ends. Tonight the sheet reaches the Poppy Grower's entry.

## Questions

1. Do the Minions and the Demon learn each other tonight?
2. The poison has ended by the time of the entry. Does that matter?
3. Do they learn each other on some later night?

## Candidate answers

- **Yes, tonight.** By the entry the Poppy Grower is no longer poisoned.
- **No, never.** The death is the trigger, and it was judged of a poisoned player. It missed, so there is nothing to do at the entry, tonight or later. *(Proved.)*
- **No tonight, yes once sober.** The telling is merely delayed.

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `poi` | Poisoner | Poi | token | |
| `pop` | Poppy Grower | Pop | token | |
| `e` | droison field on Pop | | `poi` | next dusk |

**Hypotheses**

- H1. `e ∈ Active(t)` from its creation until dusk at `t2`; `Functional(poi)` throughout.
- H2. At `t1 < t2`, `Execute(Pop)` and then `Die(Pop, execution)`.
- H3. At `t3 > t2` the Poppy Grower's entry comes up.

**Claim.** No telling of the evil players to each other is made at `t3` or at any later tick by reason of `pop`.

## State at each tick

![t0](../img/19-t0.svg)

![t1](../img/19-t1.svg)

![t2](../img/19-t2.svg)

![t3](../img/19-t3.svg)

## Proof

1. `onDeath(pop)` comes up at the tick of the death and is judged at the tick before. [P9, P10, H2]
2. At that tick `Droisoned(Pop)`, so `Suspended(pop)` and `¬Functional(pop)`. [A8, H1; A5; A6]
3. The showing of the evil players to each other is what this trigger does, at the tick of the death, and only if it was functional when judged (Poppy Grower, theory 9). It was not: nothing is shown. [P11, step 2]
4. At `t3` nothing is carried out; nothing is addressed to any other player. [S1, P11]
5. At `t3` `pop` is a husk and not suspended; neither is read. [A4; A8 with `Expired(e, t2)`; S2: a reminder judges nothing]
6. No later tick changes this. [L23] ∎

**Remark (the standing half).** While `pop` was poisoned the standing clause was not functional either, so the first night's tellings, had they been due then, would have been made. Here they were withheld on the first night, by a Poppy Grower who was working then, and what was not told then is not told later for that reason. The evil team of this game never learn each other from the rules.
