# Proposition 33: A Princess is drunk by day and sober at night

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

On her first day the Princess nominates the Preacher, who is executed. The Princess was drunk all day and is sober from dusk. That night the Imp chooses the Empath.

## Questions

1. Does the Empath die?
2. What if the Princess was sober by day and is drunk at night?
3. What if the Preacher was executed and did not die?

## Candidate answers

- **The Empath dies.** The ability was not working when the Princess nominated.
- **The Empath lives.** The nomination and the execution are facts of the day; the stopping is done at night, and that is when the ability must work. Sober then drunk: the Empath dies. The Preacher need not have died. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `pri` | Princess | Pri | token | |
| `e` | droison field on Pri | | a functional source | next dusk |
| `f` | `protected(p, {a Demon's ability})`, every p | | `pri` | dawn |

**Hypotheses**

- H1. It is Pri's first day. `Nominated(Pri, Pre, s)` and `Executed(Pre, s')` are of today, with `e` in force throughout the day.
- H2. Dusk expires `e`; no other field is on Pri; Pri is alive.
- H3. At `t`, that night, the functional Imp chooses Emp: `Kill(Emp, imp, t)`. Nothing else protects Emp.

**Claim.** `Survived(Emp, imp, t)`.

## State at each tick

![s](../img/33-s.svg)

![s'](../img/33-sx.svg)

![t0](../img/33-t0.svg)

![t](../img/33-t.svg)

## Proof

1. The Princess's night part reads the record: both events are of her first day and the nominee is not herself. [Princess, theory 9; D1, D4; E1]
2. Neither record needed `pri` to function: nominating and being executed are acts of the day. [L26]
3. `f` is created for the night, and `f ∈ Active(t)`: its source is alive and not droisoned. [A9, H2]
4. The kill is stopped. [K2, step 3]
5. The Imp's ability has been used, and anything else it does happens. [K6]
6. Variant 2: with a droison field live on Pri at `t`, `f ∉ Active(t)`, and the kill ends in `Die`. [L29; K5]
7. Variant 3: the row reads `Executed`, not `Died`, so a Preacher who lived changes nothing. [L24] ∎

**Remark.** These are the official almanac's rulings. They are why the Princess is a call and not a trigger, though the night sheet words her entry as a reminder.
