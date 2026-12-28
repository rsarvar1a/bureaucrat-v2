# Proposition 52: The Acrobat beside the Tea Lady

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Acrobat chose the Tea Lady tonight, while she was sober, and sits beside her; both her alive neighbours are good, so the Acrobat cannot die. Later that night the Imp chooses the Sweetheart, who sits elsewhere, and the Storyteller chooses the Tea Lady as the player who is drunk from now on.

## Questions

1. The Acrobat dies if their chosen player becomes drunk tonight, and cannot die while the Tea Lady protects them. The Tea Lady is both. Which wins?
2. Who is dead at dawn?

## Candidate answers

- **The Acrobat lives.** They were protected when the Imp struck. *(Coherent under a single copy for the whole step. Not the result here.)*
- **The Acrobat dies.** Their death is a consequence of the Tea Lady's drunkenness, so it sees her protection gone. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `imp` | Imp | Imp | token | printed |  |
| `swe` | Sweetheart | Swe | token | printed | on death: the Storyteller chooses p, `droison(p) [swe, none]` |
| `tea` | Tea Lady | Tea | token | printed | standing: `protected(Acr, any)`, `protected(Goo, any)` |
| `acr` | Acrobat | Acr | token | printed | chose Tea tonight; field `w = watched(Tea) [acr, dawn]`; while `w` is in force, if Tea is droisoned: "you die" |

**Hypotheses**

- H1. Tea's alive neighbours are Acr and Goo, both good. Swe is neither, so they are the same after Swe's death.
- H2. At `c1`: Imp, Swe, Tea, Acr and Goo are alive and nobody is droisoned, so `imp`, `swe`, `tea` and `acr` are functional. `w` and the two protections are in force. Nothing else protects Acr; nothing protects Swe; neither holds a replacement of a kill.
- H3. Earlier that night the Imp chose Swe. The step in hand is that choice's effect: `Kill(Swe, imp)`.
- H4. The Storyteller's choice for `swe` is Tea.
- H5. No other ability in play names these deaths.

**Claim.** Round 1: `Die(Swe, imp)`. Round 2: `s = droison(Tea) [swe, none]` is created; after settling `tea` does not function and `protected(Acr, any)` is out of force. Round 3: `Kill(Acr, acr)` ends in `Die(Acr, acr)`. The step ends with Swe and Acr dead and Tea droisoned.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

![c1](../img/52-c1.svg)

![r1](../img/52-r1.svg)

![r2](../img/52-r2.svg)

![r3](../img/52-r3.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**Round 1** (copy `c1`; event `Kill(Swe, imp)`)

1. The effect is judged on `c1`: `imp` functional, applied. The kill is resolved on `c1`: `Die(Swe, imp)`. [P13, P3, E2, K2, K4, K5, H2, H3]
2. `Die(Swe)` opens `swe`'s occasion, judged on `c1` of a living holder: functional. Its effect is an event of round 2. [D7, P10, L20, E2]
3. Applied and settled: Swe is dead; `swe` works when dead and is no husk. Tea's neighbours are unchanged. [E3, A4, R59, H1]

**Round 2** (copy `c2`; event: the creation of `s`)

4. The effect is applied: the Storyteller chooses Tea, and `s` is created. [P3, E6, H4, the Sweetheart's row in 9.1]
5. Settled: `s` is in force, its source `swe` working while dead and sober (R59), so Tea is droisoned and `tea` is suspended. The two protections have a source that does not function and lie on no ring: out of force. `w` stays in force, Acr not being droisoned. Nothing was opened, so the round produces no events: the state is saturated. [A8, A9, A5, A6, A10, L29, E2]
6. What stands is read of the saturated state: `acr` functions there, `w` is in force and Tea is droisoned. Its standing clause gives `Kill(Acr, acr)`, the event of round 3. [E2, V2, H2]

**Round 3** (copy `c3`, that saturated state; event `Kill(Acr, acr)`)

7. The kill is resolved on `c3`: no protection is in force on Acr (step 5), and nothing replaces it. `Die(Acr, acr)`. [E2, K2, K4, K5, H2]
8. Round 4 has no events; the step ends. [E2, H5] ∎

## At the table

- Two deaths are announced at dawn: the Sweetheart and the Acrobat.
- The Tea Lady is drunk for the rest of the game, and protects nobody.
- A protector cannot save a player from a death that the protector losing their ability causes.

## Remarks: what would change the result

- **Reading the whole step on one copy.** Step 7 would read `c1`: protected, `Survived`.
- **The clause is standing (R56).** It is read where the Sweetheart's drunkenness has landed and settled, and that is the state in which the Tea Lady protects nobody. Had the same step also left the Acrobat drunk, the clause would give nothing until the Acrobat was sober again, and nothing at all once dawn had come.
- **Who the Storyteller makes drunk.** Choosing the Acrobat instead leaves the Tea Lady sober and the Acrobat alive; choosing anyone else changes nothing.

## From the almanac

- Acrobat: "If the chosen player is sober and healthy at the time the Acrobat picks, but becomes drunk or poisoned later in the night, the Acrobat dies."
- Tea Lady: "If both your alive neighbors are good, they can't die."
- Sweetheart: "The Storyteller chooses which player becomes drunk."
