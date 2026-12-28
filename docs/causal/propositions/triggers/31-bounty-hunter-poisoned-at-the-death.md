# Proposition 31: A Bounty Hunter's player dies while the Bounty Hunter is poisoned

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Bounty Hunter knows an evil player. That player is executed today while the Bounty Hunter is poisoned. The poison ends at dusk. Tonight the Bounty Hunter's entry on the sheet comes up.

## Questions

1. Does the Bounty Hunter learn another evil player tonight?
2. Is what they are told true?
3. How is this different from the poisoned Poppy Grower of Proposition 19?

## Candidate answers

- **Nothing is learned.** The ability was not working when its player died.
- **They learn a new evil player, truly.** The death is only a fact the ability looks up when it is called; it is at its call that it must be working. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `bh` | Bounty Hunter | Bou | token | |
| `e` | droison field on Bou | | a functional Poisoner | next dusk |

**Hypotheses**

- H1. `bh` has told Bou the player q. At `s`, by day, `Died(q, execution, s)`, with `e` in force.
- H2. Dusk at `t1 > s` expires `e`; no other field is on Bou.
- H3. At `t2 > t1` the Bounty Hunter's entry comes up; Bou is alive. Some other player registers as evil.

**Claim.** At `t2` Bou is told a player who registers as evil.

## State at each tick

![s](../img/31-s.svg)

![t1](../img/31-t1.svg)

![t2](../img/31-t2.svg)

## Proof

1. The Bounty Hunter's night part is a call that reads the record, not a trigger on the death. [Bounty Hunter, theory 9; P12]
2. It comes up at `t2` and is judged at `t2 − 1`: `e` has expired, Bou is alive, so `bh` is functional. [P2; A7, H2; L3]
3. Its condition reads `Died(q, ·)` since the last telling: recorded at `s`. [D6, H1; E1]
4. The telling is made, and holds. [L27; P4, H3] ∎

**Remark (the difference from the Poppy Grower).** The Poppy Grower's telling is settled by the Poppy Grower's own death, when the ability is last able to work; nothing of it is judged at night (P11). The Bounty Hunter is alive at night and their ability is called then (P12). Had the Bounty Hunter been sober at the death and poisoned at their entry, the telling would be made and would be a free slot (P4). The Mezepheles is the same: the word said by day is a recorded fact, and the turning is done at the Mezepheles's place on the sheet, if the Mezepheles is working there.
