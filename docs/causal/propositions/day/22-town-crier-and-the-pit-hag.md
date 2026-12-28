# Proposition 22: A Minion nominates, then is changed

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Today the Poisoner nominated a player. Tonight the Pit-Hag, whose entry comes before the Town Crier's, turns the Poisoner into the Mayor. Then the Town Crier's entry comes up. Nobody else who nominated today is a Minion.

## Questions

1. Is the Town Crier told yes or no?
2. Would it differ if the Poisoner had died before the night?

## Candidate answers

- **No.** When the Town Crier is told, nobody who nominated is a Minion.
- **Yes.** A Minion nominated today. What that player is now is beside the point. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder |
|---|---|---|
| `tc` | Town Crier | Cri |
| `pit` | Pit-Hag | Pit |

**Hypotheses**

- H1. At `s`, by day, `Nominate(Poi, q, s)`, with `character(Poi, s) = Poisoner`, a Minion. No permission to misregister lies on Poi at `s`.
- H2. At `t1 > s`, in the night, a functional `pit` chooses Poi and the Mayor, not in play: `Change(Poi, Mayor)`.
- H3. At `t2 > t1` the Town Crier's entry comes up; `Functional(tc, t2 − 1)`.
- H4. No other `Nominated(p, ·)` of today has p registering as a Minion at its tick.

**Claim.** The Town Crier is told yes.

## State at each tick

![s](../img/22-s.svg)

![t1](../img/22-t1.svg)

![t2](../img/22-t2.svg)

## Proof

1. `Nominated(Poi, q, s)` is recorded and stays. [D1, E1]
2. At `t2`, `character(Poi) = Mayor`, a Townsfolk. [E5, H2]
3. The Town Crier's telling is true iff some nomination of today was made by a player registering as a Minion, read as at the nomination. [Town Crier, theory 9; D6]
4. That reading of Poi is `truth(Poi, type, s) = Minion`. [L25, H1]
5. `tc` is functional when judged, so the telling holds: yes. [P4, H3, steps 3 and 4] ∎

**Remark.** This is the almanac's Flowergirl ruling ("if the Demon changes players after the original Demon voted but before the Flowergirl wakes, the Flowergirl detects the original Demon") made a rule of the record rather than of one character. A death changes nothing either: `Nominated` is the record, and the dead Poisoner was a Minion at `s`.
