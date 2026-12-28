# Proposition 49: The Lleech's host is executed with five alive

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Five players are alive, none a Traveller: the Lleech, its host, the Scarlet Woman and two Townsfolk. The town executes the host.

## Questions

1. The host dies and the Lleech dies of it. When the Scarlet Woman counts the living, is the host among them?
2. Does the game go on?

## Candidate answers

- **The Scarlet Woman becomes the Lleech.** Five were alive when the execution began. *(Coherent under a single copy for the whole step. Not the result here.)*
- **She does not.** The count is taken just before the Demon dies, and the host is already dead then: four. *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `lle` | Lleech | Lle | token | printed | host: Hos; `droison(Hos) [lle, none]`; standing: `protected(Lle, any)` while Hos is alive, and "you die" when Hos is dead |
| `sca` | Scarlet Woman | Sca | token | printed |  |

**Hypotheses**

- H1. At `c1`, the boundary between a day and its dusk: exactly five players are alive, Lle, Hos, Sca and two Townsfolk, none a Traveller. Nobody but Hos is droisoned, so `lle` and `sca` are functional. `protected(Lle, any)` is in force.
- H2. Nothing protects Hos. Hos is poisoned, so no ability of theirs replaces a kill; Lle holds no replacement.
- H3. Hos is on the block: the day's execution is `Execute(Hos)`.
- H4. No other ability in play names these deaths.

**Claim.** Round 1: `Executed(Hos)` and `Die(Hos, execution)`. Round 2: `Kill(Lle, lle)` ends in `Die(Lle, lle)`; `sca`'s occasion is judged with four players alive and its effect is not applied. The step ends with Hos and Lle dead, Sca still the Scarlet Woman, and no living Demon.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

![c1](../img/49-c1.svg)

![r1](../img/49-r1.svg)

![r2](../img/49-r2.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**Round 1** (copy `c1`; event `Execute(Hos)`, carrying `Kill(Hos, execution)`)

1. Hos was alive at `c1`, so the execution carries a kill, resolved on `c1`: not stopped, not replaced. `Die(Hos, execution)`. [D4, D4a, D5, K2, K3, K4, K5, H2, H3]
2. Applied and settled: Hos is dead. `protected(Lle, any)` is live only while its condition holds, and the host is no longer alive: it is not live. The death opened nothing, so the round produces no events: the state is saturated. [E3, A7, T5, E2, H4]
3. What stands is read of the saturated state: `lle` functions there and its host is dead. Its standing clause gives `Kill(Lle, lle)`, the event of round 2. [E2, V2, H1]

**Round 2** (copy `c2`, that saturated state: four alive; event `Kill(Lle, lle)`)

4. The kill is resolved on `c2`: no protection is live on Lle, and nothing replaces it. `Die(Lle, lle)`. [E2, K2, K4, K5, H2]
5. `Die(Lle)`, of a Demon, opens `sca`'s occasion, judged on `c2`. `sca` is functional, but its condition, five or more players who are not Travellers alive at the tick before, is read on `c2`: four. The effect is not applied, and nothing later makes it happen. [D7, P10, E2, P3, L23, the Scarlet Woman's row in 9.1]
6. Applied: Lle is dead. Round 3 has no events; the step ends. No living player is a Demon. [E3, E2] ∎

## At the table

- The Storyteller announces the execution and the game ends: good wins. (Who has won is read when the step ends, E2. The theory does not yet define winning; the almanac does.)
- With a Lleech, the Scarlet Woman needs six alive before the host is executed, not five: the host is one death, the Lleech the next.
- The same holds at night: a Demon who dies of another death is counted after that death.

## Remarks: what would change the result

- **Reading the whole step on one copy.** Step 5 would read `c1`: five alive. Sca becomes the Lleech, with three players left.
- **Treating the two deaths as one event.** If the Lleech's death were the same event as the host's, not a consequence of it, the count would again be five.
- **The clause is standing (R56).** It is read where round 1 comes to rest. Nothing else was set off by the host's death here, so that is at once. With a Minion host and a Minstrel it is not: the music lands first, and the Lleech lives through it (Proposition 53).
- **At night.** Nothing here needs the execution. If the host dies at night instead, by the Lleech's own choice or anyone's, round 1 is that kill and the rest is the same: four are alive when the Lleech dies.

## From the almanac

- Scarlet Woman: "If there are five or more players just before the Demon dies—that is, four or more players left alive after the Demon dies—then the Scarlet Woman immediately becomes the Demon."
- Lleech: "If the player that the Lleech chose dies, the Lleech dies as well. If this means that only one or two players are left alive, good still wins, because the Demon is dead."
