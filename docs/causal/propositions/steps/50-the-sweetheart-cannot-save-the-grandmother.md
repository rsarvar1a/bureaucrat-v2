# Proposition 50: The Sweetheart cannot save the Grandmother

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Sweetheart is the Grandmother's grandchild. At night the Imp chooses the Sweetheart, and the Storyteller chooses the Grandmother as the player who is drunk from now on.

## Questions

1. The Sweetheart's death makes the Grandmother drunk and kills her. A drunk Grandmother does not die with her grandchild. Is she drunk in time?
2. May the Storyteller settle the Sweetheart first to spare her?

## Candidate answers

- **The Grandmother lives.** The Storyteller resolves the Sweetheart's drunkenness first, and a drunk Grandmother has no ability. *(Not available: the two have one cause and neither sees the other, P14.)*
- **The Grandmother dies, drunk.** Both abilities fire on the same death, each judged before it. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `imp` | Imp | Imp | token | printed |  |
| `swe` | Sweetheart | Swe | token | printed | on death: the Storyteller chooses p, `droison(p) [swe, none]` |
| `gra` | Grandmother | Gra | token | printed | grandchild: Swe |

**Hypotheses**

- H1. At `c1`: Imp, Swe and Gra are alive and nobody is droisoned, so `imp`, `swe` and `gra` are functional. Nothing protects Swe or Gra, and neither holds a replacement of a kill.
- H2. Earlier that night the Imp chose Swe. The step in hand is that choice's effect: `Kill(Swe, imp)`.
- H3. The Storyteller's choice for `swe` is Gra.
- H4. No other ability in play names these deaths.

**Claim.** Round 1: `Die(Swe, imp)`. Round 2: `s = droison(Gra) [swe, none]` is created, and `Kill(Gra, gra)` ends in `Die(Gra, gra)`. The step ends with Swe and Gra dead and `s` in force on Gra.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

![c1](../img/50-c1.svg)

![r1](../img/50-r1.svg)

![r2](../img/50-r2.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**Round 1** (copy `c1`; event `Kill(Swe, imp)`)

1. The effect is judged on `c1`: `imp` functional, applied. The kill is resolved on `c1`: not stopped, not replaced. `Die(Swe, imp)`. [P13, P3, E2, K2, K3, K4, K5, H1, H2]
2. `Die(Swe, imp)` opens two occasions, both judged on `c1`: `swe`'s, of a living holder, functional; and `gra`'s, functional, Gra not being droisoned at `c1`. The effects of both are events of round 2. [D7, P10, L20, V2, P14, E2, H1]
3. Applied and settled: Swe is dead; `swe` works when dead and is no husk. Nothing else changes. [E3, A4, R59]

**Round 2** (copy `c2`: Gra alive and not droisoned; events: the creation of `s`, and `Kill(Gra, gra)`)

4. Both effects are applied, each having been judged functional in step 2. Neither sees the other and neither is undone by it: that `s` lands on Gra does not reach back to whether `gra` fired. [P3, P11, P14, L37]
5. The Storyteller chooses Gra, and `s` is created. [E6, H3, the Sweetheart's row in 9.1]
6. `Kill(Gra, gra)` is resolved on `c2`: not stopped, not replaced. `Die(Gra, gra)`. [E2, K2, K4, K5, H1]
7. Applied together and settled: Gra is dead; `s` is in force, its source `swe` working while dead and sober (R59). Round 3 has no events; the step ends. [E3, A9, E2] ∎

## At the table

- Two deaths are announced at dawn: the Sweetheart and the Grandmother.
- The Sweetheart's drunkenness, aimed at the Grandmother, is spent on a dead player. A Storyteller who wants it to matter chooses someone else.
- To be spared, the Grandmother must already be drunk when the Imp strikes, as in the almanac's example with the Sailor.

## Remarks: what would change the result

- **An order chosen at the table.** If the Storyteller could apply the drunkenness before the Grandmother is judged, she would live. P14 forbids it: there is no order between two things with one cause.
- **The Storyteller's choice as a step of its own.** If choosing the player is a step (P13), the drunkenness lands one round later still, after the Grandmother is dead. Same result.
- **The night sheet.** If the Grandmother's death waits for her place on the sheet, it is pending and nothing is judged there (P11): she dies though drunk by then.
- **Reading the whole step on one copy** gives the same result. This case does not separate the two models; it tests siblings.
- **By day.** The same proof holds with a Yaggababble killing the Sweetheart by day for a saying of the phrase: only step 1 changes, as in Proposition 47 (b).

## From the almanac

- Grandmother, example: "Sarah is killed by the Demon, but the Grandmother is drunk because of the Sailor, so the Grandmother remains alive." There she was drunk before the kill.
- Sweetheart: "When you die, 1 player is drunk from now on." "The Storyteller chooses which player becomes drunk."
