# Proposition 25: A Spy nominates the Virgin

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Spy nominates the Virgin, who has not been nominated before and is sober. That night the Town Crier's entry comes up. Nobody else who nominated today is a Minion.

## Questions

1. May the Spy be executed by the Virgin's ability?
2. If the Spy is executed that way, is the Town Crier then told no, since the nominator "was a Townsfolk"?
3. What if the Spy was poisoned when nominating?

## Candidate answers

- **Never executed.** The Spy is a Minion.
- **May be executed, and the Town Crier may still be told yes.** Each ability asks its own question, and the Storyteller answers each. *(Proved.)*
- **Whatever the Virgin saw, the Town Crier sees.**
- **Poisoned: the Spy registers truly to both.** *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source |
|---|---|---|---|
| `spy` | Spy | Spy | token |
| `vir` | Virgin | Vir | token |
| `tc` | Town Crier | Cri | token |
| `m` | `mayRegister(Spy, character, good characters)` | | `spy` |

**Hypotheses**

- H1. At `s`, `Nominate(Spy, Vir, s)`; `Functional(vir, s − 1)`, unspent.
- H2a. `Functional(spy)` at every tick from `s − 1` to `t`, so `m ∈ Active` throughout. H2b (the variant). `Droisoned(Spy)` at every tick from `s − 1` to `t`, by a field with a functional source that is not `spy`.
- H3. At `t > s`, in the night, the Town Crier's entry; `Functional(tc, t − 1)`.
- H4. No other nominator of today registers as a Minion.

**Claim.** Under H2a the Storyteller may choose that the Spy is the day's execution (`Execute(Spy)` at the boundary that follows s) or not, and, independently, that the Town Crier is told yes or no. Under H2b there is no execution and the Town Crier is told yes.

## State at each tick

H2a, the Spy sober throughout:

![a s](../img/25-a-s.svg)

![a t](../img/25-a-t.svg)

H2b, the Spy poisoned throughout:

![b s](../img/25-b-s.svg)

![b t](../img/25-b-t.svg)

## Proof

1. The Virgin's occasion comes up at `s`, is judged at `s − 1`, and its effect is applied. Its condition reads the type of the nominator: a reading. [P9, P10, P3, H1; G2]
2. Under H2a that reading is the Storyteller's choice among Minion (the truth) and the types of the characters in V, with the type that of the registered character. [G4, G5]
3. If it comes out Townsfolk, the Spy is the day's execution, at the boundary that follows s; otherwise not. [Virgin, theory 9; D4, D4a]
4. The Town Crier's telling reports the type of Spy as Spy registered to it at `s`. `m` was in force at `s`, so that is again the Storyteller's choice among the same values, made at `s`. [D6, L33, H2a]
5. It is a different reading from the Virgin's, so it may come out differently. [L26]
6. Under H2b, `m ∉ Active` at any tick from `s − 1` to `t`: its source is not functional and nothing sustains it. Both readings are the truth, Minion. [L15]
7. So the Virgin's condition fails: no execution; and the Town Crier's telling is yes. [steps 1, 4 and 6; P4, H3, H4] ∎

**Remark.** The Spy here is in the same state from the nomination to the Town Crier's waking. Proposition 34 takes the two cases where it changes in between.
