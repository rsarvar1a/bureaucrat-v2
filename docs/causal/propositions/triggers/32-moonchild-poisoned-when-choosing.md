# Proposition 32: A Moonchild chooses while poisoned

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Moonchild is executed while poisoned and, on learning they are dead, publicly chooses the Chef, who is good. The poison ends at dusk. That night the Moonchild's place on the sheet comes up.

## Questions

1. Does the Chef die?
2. What if the Moonchild was sober when choosing and is poisoned at night?
3. What if the chosen player is a Goon who was good when chosen and is evil by night?

## Candidate answers

- **No.** The ability was not working when it was used.
- **Yes.** Choosing is only something the Moonchild does; the killing is done at night, and that is when the ability must work. Sober then poisoned: the Chef lives. The Goon dies. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Expiry |
|---|---|---|---|---|
| `moo` | Moonchild | Moo | token | |
| `e` | droison field on Moo | | a functional Poisoner | next dusk |

**Hypotheses**

- H1. At `s`, by day, `Died(Moo, execution, s)` with `e` in force; `Learns(Moo, dead, s)`.
- H2. At `s + 1`, `Chose(Moo, ·, Chef)`; Chef is alive and registers as good at `s + 1`. The choice follows the execution inside the boundary of the day, before dusk (D4a).
- H3. Dusk at `t1 > s + 1` expires `e`; no other field is on Moo. The Moonchild's entry comes up at `t2 > t1`. No protection or replacement applies to Chef.

**Claim.** `Die(Chef, moo)` at `t2`.

## State at each tick

![s](../img/32-s.svg)

![s+1](../img/32-sp1.svg)

![t1](../img/32-t1.svg)

![t2](../img/32-t2.svg)

## Proof

1. The choice is protocol: it is made and recorded whether or not `moo` functions. [Moonchild, theory 9; P1; E1]
2. The kill is a call at the Moonchild's place, judged at `t2 − 1`. [P12, P2]
3. At `t2 − 1`, `e` has expired and no field is on Moo. `moo` works when dead for this (its text has the holder act after dying), so it is functional. [A7, H3; V5]
4. Its condition reads the record: Chef was chosen, and registered as good at the tick of the choice. [D6, H2]
5. `Kill(Chef, moo)`, which ends in `Die`. [L27; K5, H3]
6. Variant 2: with `e` live at `t2 − 1` and not at the choice, the call is judged of a suspended `moo` and no kill is produced. [P3, A5]
7. Variant 3: the Goon's alignment is read as at the choice, so the kill is produced whatever it is at `t2`. [D6] ∎

**Remark.** All three are the official almanac's own rulings.
