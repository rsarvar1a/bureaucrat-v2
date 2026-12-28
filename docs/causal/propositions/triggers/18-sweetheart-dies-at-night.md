# Proposition 18: A Sweetheart dies in the night

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

On the second night the Imp kills the Sweetheart. The Storyteller chooses the Empath to be the drunk player. The Empath's entry on the sheet comes after the Imp's, and the Sweetheart's own entry comes after the Imp's and before the Empath's.

## Questions

1. From when is the Empath drunk: the moment of the death, the Sweetheart's entry on the sheet, or the next day?
2. Is what the Empath is told tonight held to be true?
3. What happens at the Sweetheart's entry?

## Candidate answers

- **At the Sweetheart's entry.** The sheet has one, so that is when the ability acts.
- **At the death.** The ability is opened by the death, not by the sheet. The Empath is drunk from that tick, tonight's number is free, and the entry is a reminder. *(Proved.)*
- **Never.** The Sweetheart is dead, and a dead player's ability does not work.

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `imp` | Imp | Imp | token | printed |
| `sw` | Sweetheart | Swe | token | printed |
| `emp` | Empath | Emp | token | printed |
| `e` | droison field on Emp | | `sw` | created at `t1` |

**Hypotheses**

- H1. Before `t1` no field is live; all three players are alive; each instance is created and not replaced. No field is put on Swe and Swe's character does not change, up to `t3`.
- H2. At `t1`, in the Imp's entry, `Die(Swe, imp, t1)`.
- H3. The Storyteller's choice for the Sweetheart is Emp.
- H4. The Empath's entry comes up at `t3 > t1`; the Sweetheart's at `t2`, `t1 < t2 < t3`.

**Claim.** `Droisoned(Emp, t)` for every t from `t1` to `t3`, and after it for as long as H1 goes on holding. The Empath's telling at `t3` is a free slot. Nothing happens at `t2`.

## State at each tick

![t0](../img/18-t0.svg)

![t1](../img/18-t1.svg)

![t2](../img/18-t2.svg)

![t3](../img/18-t3.svg)

## Proof

1. `onDeath(sw)` is triggered: it comes up at `t1`, not at `t2`. [P9, H2]
2. `judged(onDeath(sw)) = t1 − 1`, and `Functional(sw, t1 − 1)`. [P10; L3, H1]
3. Its effect is applied at `t1`: `e = field droison(Emp) [sw, none]` is created. [P3, steps 1 and 2, H3; Sweetheart, theory 9]
4. `sw` works when dead, so it is no husk after `t1`; Swe is not droisoned, so `Functional(sw, t)` from `t1` on. `Live(e, t)`: it has no expiry and its source is instantiated. [A4, L3, H1; A7; R59]
5. `e ∈ Active(t1)`: it is new, so in `S0`, and its source functions in any set, there being no field on Swe. [A10, A9, step 4]
6. `Droisoned(Emp, t)` from `t1` on. [A8, steps 4 and 5; L49]
7. The Empath's occasion at `t3` is judged at `t3 − 1 ≥ t1`, where `emp` is suspended and so not functional. [L21; A5, A6, step 6]
8. It still runs, and its telling is a free slot. [P1 (it presents: held down by its own holder's droison, A6); P4]
9. At `t2` nothing comes up: the Sweetheart has no scheduled occasion, and a trigger leaves nothing to be done after its tick (P11). Its entry is a reminder. [S1, S2, step 3] ∎

**Remark (what can end it).** The almanac's "this ability works while the Sweetheart is dead" is taken at its word (R59): the drunkenness lasts as long as the dead Sweetheart's ability does. If a Poisoner chooses the dead Sweetheart, the Empath is sober until that poison ends, and drunk again after. If the dead Sweetheart becomes another character, the Empath is sober for good (L49). Before R59 the field had no source, and nothing ended it.
