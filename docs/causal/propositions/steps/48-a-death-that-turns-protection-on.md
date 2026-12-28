# Proposition 48: A death that turns protection on

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Philosopher chose the Tea Lady some nights ago, so the real Tea Lady is drunk. The Philosopher is the Grandmother's grandchild. The Grandmother sits beside the real Tea Lady, whose two alive neighbours are both good. The Philosopher sits elsewhere, beside the Imp. At night the Imp chooses the Philosopher.

## Questions

1. The Philosopher's death is what kills the Grandmother, and also what sobers the Tea Lady beside her. Which comes first?
2. Who is dead at dawn?

## Candidate answers

- **The Grandmother dies.** The Tea Lady was drunk when the Imp struck. *(Coherent under a single copy for the whole step. Not the result here.)*
- **The Grandmother lives.** Her death is a consequence of the Philosopher's, so it sees the Tea Lady sober. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `imp` | Imp | Imp | token | printed |  |
| `phi` | Philosopher | Phi | token | printed | once, spent; chose Tea Lady; field `d = droison(Tea) [phi, none]` |
| `ptl` | Tea Lady | Phi | `phi` | semi | standing, on Phi's alive neighbours |
| `tea` | Tea Lady | Tea | token | printed | standing: `protected(Gra, any)`, `protected(Goo, any)` |
| `gra` | Grandmother | Gra | token | printed | grandchild: Phi |

**Hypotheses**

- H1. Seats, clockwise: Gra, Tea, Goo, Phi, Imp. Gra and Goo are good. So Tea's alive neighbours are Gra and Goo, before and after Phi's death; Phi's are Goo and Imp, one of them evil, so `ptl` protects nobody.
- H2. At `c1` all five are alive. `imp`, `phi` and `gra` are functional. `d` is in force, the only droison field: `tea` is suspended and does not function, so `protected(Gra, any)` and `protected(Goo, any)`, source `tea`, are live and out of force.
- H3. Nothing protects Phi, and neither Phi nor Gra holds a replacement of a kill. No other ability in play names the death of Phi.
- H4. Earlier that night the Imp chose Phi. The step in hand is that choice's effect: `Kill(Phi, imp)`.

**Claim.** Round 1: `Die(Phi, imp)`; after settling `d` is out of force, `tea` is functional and `protected(Gra, any)` is in force. Round 2: `Kill(Gra, gra)` ends in `Survived(Gra, gra)`. The step ends with Phi dead, Gra alive and Tea not droisoned.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

![c1](../img/48-c1.svg)

![r1](../img/48-r1.svg)

![r2](../img/48-r2.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**Round 1** (copy `c1`; event `Kill(Phi, imp)`)

1. The effect is judged on `c1`: `imp` functional, applied. The kill is resolved on `c1`: not stopped, not replaced. `Die(Phi, imp)`. [P13, P3, E2, K2, K3, K4, K5, H2, H3, H4]
2. `Die(Phi, imp)` opens `gra`'s occasion, judged on `c1`: functional. Its effect, `Kill(Gra, gra)`, is an event of round 2. [V2, D7, P10, P3, E2, H2]
3. Applied and settled. Phi is dead: `phi` is a husk and does not function, and so is `ptl`. `d` is still live (its source is instantiated) but its source does not function and it lies on no ring: out of force. Tea is not droisoned, so `tea` is functional. Its two protections are live (the condition holds of Gra and Goo, H1) and their source now functions: in force. [E3, A4, A6, A7, A8, A9, A10, L3, T5; as in Proposition 9]

**Round 2** (copy `c2`; event `Kill(Gra, gra)`)

4. The kill is resolved on `c2`: `protected(Gra, any)` is in force. It ends in `Survived(Gra, gra)`. No occasion on that kill opens, and nobody died of it. [E2, K2, L30, L32]
5. Round 3 has no events; the step ends. [E2] ∎

## At the table

- One death is announced at dawn: the Philosopher.
- The Grandmother does not die for this grandchild later either: the trigger has fired once, and its kill was stopped (K6).
- The real Tea Lady is sober from this moment, and protects both her neighbours.
- A Storyteller reading the grimoire as it stood when the Imp chose would expect two deaths.

## Remarks: what would change the result

- **Reading the whole step on one copy.** Step 4 would read `c1`, where `tea` is drunk: `Die(Gra, gra)`.
- **The night sheet.** If the Grandmother's death waits for her place on the sheet, it is resolved there with Tea sober: the same result (L21).
- **It is Proposition 47 run backwards.** A model that kills the Grandmother here must spare her in Proposition 47.
- **By day.** The same proof holds with a Yaggababble killing the Philosopher by day for a saying of the phrase: only step 1 changes, as in Proposition 47 (b).

## From the almanac

- Philosopher: "If the Philosopher then dies or becomes drunk or poisoned, the player they are making drunk becomes sober again."
- Tea Lady: "Update these reminders immediately based on this condition throughout the entire game."
- Grandmother: "If the Demon kills them, you die too."
