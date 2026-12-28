# Proposition 47: The Demon kills the Tea Lady, the Grandmother's grandchild

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Tea Lady is the Grandmother's grandchild and sits beside her. Both of the Tea Lady's alive neighbours are good, so the Grandmother cannot die. The Demon kills the Tea Lady, who does not protect herself.

- **(a) At night.** The Demon is an Imp, who chooses the Tea Lady.
- **(b) By day.** The Demon is a Yaggababble, who has said the secret phrase publicly today. Before any execution, the Storyteller uses that saying to kill the Tea Lady.

## Questions

1. The Demon has killed the Grandmother's grandchild, so the Grandmother dies too. The same death removes her protection. Is she still protected when hers comes?
2. Does it matter whether the kill is at night or by day?
3. Who is dead afterwards?

## Candidate answers

- **The Grandmother survives.** Her death is read against the table as it stood when the Tea Lady was struck, and then she could not die. *(Coherent under a single copy for the whole step. Rejected by ruling, R55.)*
- **The Grandmother dies.** Her death is a consequence of the Tea Lady's, so it sees the Tea Lady dead. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `dem` | Imp (a), Yaggababble (b) | Dem | token | printed | (b): one public saying today, not yet used for a death |
| `tea` | Tea Lady | Tea | token | printed | standing: `protected(Gra, any)`, `protected(Goo, any)` |
| `gra` | Grandmother | Gra | token | printed | grandchild: Tea |

**Hypotheses**

- H1. At `c1`, the settled state before the step: Dem, Tea, Gra and Goo are alive and nobody is droisoned, so `dem`, `tea` and `gra` are functional. Tea's alive neighbours are Gra and Goo, both good, so `protected(Gra, any)` and `protected(Goo, any)`, source `tea`, are in force. Nothing protects Tea. Neither Tea nor Gra holds a replacement of a kill, and nothing else protects Gra.
- H2. **(a)** It is night, and earlier in it the Imp chose Tea. The step in hand is that choice's effect: `Kill(Tea, dem)`. **(b)** It is day, before nominations close. Dem has said the phrase publicly at least once since dawn and no death has been taken for that saying. The step in hand is the Storyteller's act: for that saying the Storyteller chooses Tea, `Kill(Tea, dem)`.
- H3. No other ability in play names the death of Tea or of Gra.

**Claim.** In both variants. Round 1: `Die(Tea, dem)`, a death the Demon caused. Round 2: `Kill(Gra, gra)` ends in `Die(Gra, gra)`. `protected(Gra, any)` is in force at `c1` and out of force at `c2`. The step ends after round 2 with Tea and Gra dead.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

![c1](../img/47-c1.svg)

![r1](../img/47-r1.svg)

![r2](../img/47-r2.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**Round 1** (copy `c1`; event `Kill(Tea, dem)`)

1. The effect is judged on `c1`, where `dem` is functional, so it is applied. **(a)** It is the step after the Imp's choice. [P13, P3, H1, H2] **(b)** A Yaggababble's death is judged when it is taken, not when the phrase was said, and the choice of Tea is the Storyteller's. [P3, E6, H1, H2; the Yaggababble's entry]
2. The kill is resolved on `c1`: nothing protects Tea, nothing may prevent it, nothing replaces it. It ends in `Die(Tea, dem)`, in this round. [E2, K2, K3, K4, K5, H1]
3. `dem` is an instance of a Demon's ability, so `Die(Tea, dem)` is "the Demon kills" Gra's grandchild. It opens `gra`'s occasion, judged on `c1`: functional. Its effect, `Kill(Gra, gra)`, is an event of round 2. [V2, D7, P10, P3, E2, H1]
4. Applied and settled: Tea is dead; `tea` is a husk and does not function; the two protections have a source that does not function and lie on no ring, so they are out of force. [E3, A4, A6, A9, A10, L29]

**Round 2** (copy `c2`; event `Kill(Gra, gra)`)

5. The kill is resolved on `c2`: no protection is in force on Gra (step 4), and nothing else stops or replaces it. It ends in `Die(Gra, gra)`. [E2, K2, K4, K5, H1]
6. Nothing names that death, so round 3 has no events and the step ends. In (b) both deaths are events of the day, before its execution. [E2, D4a, H3] ∎

## At the table

- **(a)** Two deaths are announced at dawn: the Tea Lady and the Grandmother.
- **(b)** The Storyteller announces two deaths in the middle of the day, with no reason given. Nominations are still open, and neither death is an execution.
- A Demon can remove a protected Grandmother by killing her protector, when the protector is the grandchild.

## Remarks: what would change the result

- **Reading the whole step on one copy.** Step 5 would read `c1`, where the protection is in force, and end in `Survived`.
- **The night sheet, in (a).** The official sheet gives the Grandmother's death a place of its own, after the Demon's. The theory fires her trigger at once and treats that entry as a reminder. Resolved at her place instead, the result is the same: `tea` is still a husk then (L21). So at night the sheet and the step rule agree; in (b) there is no sheet, and the step rule alone gives the order.
- **Whose kill it is.** The Grandmother answers only a death the Demon caused. Had the Tea Lady been executed, or killed by a Minion, `gra`'s occasion would not open and the Grandmother would live.
- **A droisoned Demon.** No kill is produced. In (b) that is read when the death is taken, whatever Dem was when the phrase was said.

## From the almanac

- Tea Lady: "If both your alive neighbors are good, they can't die." "If a player marked CANNOT DIE would die, they remain alive."
- Grandmother: "If the Demon kills the Grandchild, the Grandmother dies too. If the Grandchild dies by any other means—such as execution, or another type of death at night—the Grandmother does not also die."
- Yaggababble: "If the Yaggababble says this phrase, the Storyteller may kill a player any time afterwards, until dawn."
