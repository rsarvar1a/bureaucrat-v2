# Proposition 34: A Spy is poisoned after nominating

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Spy nominates a player today while sober. Nobody else who nominates is a Minion. That night the Poisoner poisons the Spy, and then the Town Crier wakes.

## Questions

1. Must the Town Crier be told "yes", now that the Spy cannot misregister?
2. The mirror: the Spy was poisoned while nominating, and the poison has worn off by the time the Town Crier wakes. May the Town Crier be told "no"?

## Candidate answers

- **Yes, then yes.** The Spy misregisters to the Town Crier when the Town Crier wakes, or not at all.
- **No, then no.** The Town Crier is told how the Spy appeared to it when the Spy nominated. A sober Spy may have appeared good then, and poison that night changes nothing; a poisoned Spy appeared as a Minion then, and sobering changes nothing. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `spy` | Spy | Spy | token | |
| `poi` | Poisoner | Poi | token | |
| `tc` | Town Crier | Cri | token | |
| `m` | `mayRegister(Spy, character, good characters)` | | `spy` | |
| `e` | droison field on Spy | | `poi` | next dusk |

**Hypotheses**

- H1. At `s`, by day, `Nominate(Spy, q, s)`. No other nominator of today is a Minion or registers as one.
- H2a. No droison field is on Spy at `s`. At `t1 > s`, in the night, a functional `poi` chooses Spy: `e` is in force from `t1`.
- H2b (the mirror). `e` is in force on Spy at `s`, made the night before, and expires at dusk at `t1 > s`; no field is on Spy after it.
- H3. At `t2 > t1` the Town Crier's entry comes up; `Functional(tc, t2 − 1)`.

**Claim.** Under H2a the Storyteller may choose that the Town Crier is told yes or no. Under H2b the Town Crier is told yes.

## State at each tick

H2a, sober when nominating and poisoned that night:

![a s](../img/34-a-s.svg)

![a t1](../img/34-a-t1.svg)

![a t2](../img/34-a-t2.svg)

H2b, poisoned when nominating and sober that night:

![b s](../img/34-b-s.svg)

![b t1](../img/34-b-t1.svg)

![b t2](../img/34-b-t2.svg)

## Proof

1. `Nominated(Spy, q, s)` is recorded, and `truth(Spy, type, s) = Minion` in both cases: a droison field suspends an ability and changes no token state. [D1, E1; A5]
2. The Town Crier's telling reports the type of each nominator of today as that player registered to it at the nomination. [Town Crier, theory 9; D6]
3. Under H2a, `spy` is functional at `s` and `m ∈ Active(s)`. [H2a; A9]
4. So the reading of Spy, made at `s`, is the Storyteller's choice among Minion and the types of the good characters. If it came out a Townsfolk or an Outsider, no nominator registered as a Minion and the telling is no; if Minion, yes. Either holds. [L33; G4, G5; H1]
5. That `spy` is suspended at `t2` and `m ∉ Active(t2)` plays no part: the reading is kept. `tc` is functional at its place, so the telling holds. [D6; P4, H3]
6. Under H2b, `spy` is suspended at `s` and nothing sustains `m`: `m ∉ Active(s)`. [A5, H2b; A9]
7. So the reading of Spy at `s` is the truth: a Minion nominated. That `m ∈ Active(t2)` plays no part. The telling is yes. [L33, L15; D6; P4, H3] ∎

**Remark.** The Virgin and the Town Crier both look at the nomination when it happens, so the same moment decides both (Proposition 25); they are still two readings, and may come out differently. The Town Crier herself need not be sober by day: only at her place in the night.
