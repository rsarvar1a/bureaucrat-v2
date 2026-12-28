# Proposition 15: An Alchemist poisoned at instantiation

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

An Alchemist is poisoned at the moment their ability comes into being, and sobers later. While poisoned they are told they have the Godfather ability and are told some Outsiders.

## Questions

1. Do they have the Godfather ability while poisoned?
2. Do they have it once sober, and must it be the Godfather's?
3. Are they told the Outsiders again?
4. How does this differ from the poisoned Philosopher's empty gain, and from an Alchemist poisoned later?

## Candidate answers

- **An empty gain.** Like the Philosopher, they get nothing, ever.
- **A real ability from the start, held down.** The grant happens whether or not the Alchemist works. *(An earlier draft. Rejected: it confuses an Alchemist poisoned after the grant with one poisoned before it.)*
- **A pretence, then the grant.** The grant waits for the Alchemist's ability to work. Until then they only appear to have what they were told. When they sober the grant is made: if the Storyteller selects the same ability, the pretence becomes the real thing, with what it has already done standing, and nothing is told; if a different one, they are told and start afresh. *(This is what the theory proves.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `alc` | Alchemist | Ana | token | printed | |
| `min` | Minion ability m′ | Ana | `alc` | bound | phantom, pending; created at `t1` |

**Hypotheses**

- H1. `character(Ana) = Alchemist`. Ana is alive throughout.
- H2. `Droisoned(Ana,t1)`, by a field whose source stays functional.
- H3. At `t1`, `alc` is created.
- H4. At `t2`, that field expires. No other events.

**Claim.** At `t1` Ana is told "you have m′", with m′ unconstrained; `min` is a pending phantom, presents, and runs its own `onInstantiation`; no grant has been made. At `t2` the grant is made with a selection m. If m = m′, `min` is real and functional, is the same instance, its `onInstantiation` does not run again, and Ana need be told nothing. If m ≠ m′, `min` is replaced, a fresh instance of m is created, and Ana is told "you have m".

## State at each tick

![t1](../img/15-t1.svg)

![t2](../img/15-t2.svg)

## Proof

1. `Presents(alc,t1)` and `¬Functional(alc,t1)`. [A2 printed, A4, A6, H1, H3; A5 first disjunct, H2]
2. `onInstantiation(alc)` runs at `t1` toward Ana: `Tell(Ana, "you have m′")`, the content free. [E2, P1, P5b, P4, step 1]
3. The grant is not made: `alc` has not been functional. [P5, step 1]
4. The recipient is Ana, so `min` is created as a pending phantom of m′, bound to `alc`. [P5b]
5. `Instantiated(min,t1)` and `Presents(min,t1)`; it is not functional. [A2 bound, step 1; A4; A6: its suspension is by Ana's own droison, so it is not from afar]
6. `onInstantiation(min)` runs, in the form of m′'s experiential, its content free. [E2, P1, L5a, step 5]
7. At `t2`, `Droisoned(Ana,t2)` is false, so `Functional(alc,t2)`. [A7, A10, A8, H4; L3]
8. Nothing else falls at `t2`, so that state is where the step comes to rest, and it is the first such state in which `alc` is functional: the grant is made, and the Storyteller selects m. [P5, E2, E6, H4]
9. If m = m′: `min` ceases to be a phantom; it is the same instance, bound to a functional source, so `Functional(min,t2)`. `Met(onInstantiation(min))` stands, so it does not run again. The telling "you have m" is what Ana was last told, and may be omitted. [P5c, L4, P1, E1, P8]
10. If m ≠ m′: `min` is `Replaced`; a fresh real instance of m is created, functional, whose `onInstantiation` runs; `Tell(Ana, "you have m")`. [P5c, P5, L4, E2] ∎

**Remark (the Godfather).** With m′ the Godfather: at `t1` Ana is told Outsiders, which need not be the ones in play. If the Storyteller keeps the Godfather at `t2`, Ana is not told them again, and from then on is woken to kill when an Outsider has died.

**Remark (three cases, three answers).** A poisoned Philosopher's choice is a commitment: it is spent, and what it leaves is a pretence that never becomes real (Proposition 14). An Alchemist poisoned after their grant holds a real ability, held down, and has it back when sober. An Alchemist poisoned before it holds a pretence, and the grant is still to come.

**Remark (the Boffin).** A Boffin poisoned at the start is told a selection; the Demon is the recipient, so no instance exists and the Demon is shown nothing (P5b). When the Boffin first functions the grant is made, the selection need not be the one the Boffin was told, the Demon is told, and the Boffin is told unless nothing has changed (P6a, P8).
