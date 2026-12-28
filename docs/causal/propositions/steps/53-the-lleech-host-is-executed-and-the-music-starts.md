# Proposition 53: The Lleech's Minion host is executed, and the music starts

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Seven players are alive, none a Traveller: the Lleech, its host the Baron, the Scarlet Woman, the Minstrel and three Townsfolk. The town executes the Baron.

## Questions

1. The Baron's death starts the Minstrel's music, and leaves the Lleech with a dead host. A drunk Lleech does not die with its host. Does the Lleech die at the execution?
2. If not, does it ever die of its dead host?
3. Does the Scarlet Woman become the Demon, and when?

## Candidate answers

- **The Lleech dies at the execution.** There is a moment when the Baron is dead and the music has not begun, and in it the Lleech is sober with a dead host. *(Proved by an earlier draft, which read the standing clause in that moment. Rejected by ruling, R56: what stands is not read in passing.)*
- **The Lleech lives, and never dies of it.** It was drunk when its host died, and that chance has gone. *(Not the result: "if and only if they are dead" is a standing condition, not a trigger that can miss.)*
- **The Lleech lives through the music and dies when it ends.** *(Proved.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Notes |
|---|---|---|---|---|---|
| `lle` | Lleech | Lle | token | printed | host: Bar; `droison(Bar) [lle, none]`; standing: `protected(Lle, any)` while Bar is alive; standing clause: "you die" while Bar is dead |
| `sca` | Scarlet Woman | Sca | token | printed |  |
| `min` | Minstrel | Min | token | printed | when a Minion dies by execution: one field on everyone else |
| `ll2` | Lleech | Sca | token | printed | created at dusk of day d+1, in (a) |

**Hypotheses**

- H1. At `c1`, the boundary between day d and its dusk: exactly seven players are alive, Lle, Bar, Sca, Min and three Townsfolk, none a Traveller. Nobody but Bar is droisoned, so `lle`, `sca` and `min` are functional. `protected(Lle, any)` is in force.
- H2. Nothing protects Bar, and neither Bar nor Lle holds a replacement of a kill.
- H3. Bar is on the block: the day's execution is `Execute(Bar)`.
- H4. No other ability in play names these deaths. From then until the dusk of day d+1 Min stays alive and is not droisoned, nothing else droisons or sobers anyone, and nothing protects Lle.
- H5. **(a)** Lle is not executed on day d+1, and five or more players who are not Travellers are alive at its dusk. **(b)** Lle is the day's execution of day d+1.

**Claim.** At the execution. Round 1: `Die(Bar, execution)`. Round 2: `m = droison(Q) [min, dusk of day d+1]` is created, Q being every player but Min. The step comes to rest with Lle droisoned, so `lle`'s standing clause gives nothing: Lle is alive. That night `lle` kills nobody. **(a)** At the dusk of day d+1 `m` expires; in the saturated state `lle` functions with a dead host and gives `Kill(Lle, lle)`, which ends in `Die(Lle, lle)`; `sca` is judged functional with five or more alive, and `Change(Sca, Lleech)` creates `ll2`, functional, whose choice of a host that night is applied. **(b)** `Execute(Lle)` ends in `Die(Lle, execution)`; `sca` is judged droisoned and its effect is not applied; no Demon is left alive.

## State at each round

`c1` is the state before the step; `r1`, `r2`, … are the states after each round (E2).

The execution, the night, and (a) the dusk of day d+1:

![a c1](../img/53-a-c1.svg)

![a r1](../img/53-a-r1.svg)

![a r2](../img/53-a-r2.svg)

![a n](../img/53-a-n.svg)

![a d1](../img/53-a-d1.svg)

![a d2](../img/53-a-d2.svg)

![a d3](../img/53-a-d3.svg)

(b) The Lleech is executed on day d+1:

![b n](../img/53-b-n.svg)

![b x](../img/53-b-x.svg)

## Proof

The copy of round n is written `cn` (E2). "Judged on `cn`" is what P10 calls judged at the tick before.

**The execution, round 1** (copy `c1`; event `Execute(Bar)`, carrying `Kill(Bar, execution)`)

1. The kill is resolved on `c1`: not stopped, not replaced. `Die(Bar, execution)`. [D4, D4a, D5, K2, K3, K4, K5, H2, H3]
2. `Die(Bar, execution)`, of a Minion, opens `min`'s occasion, judged on `c1`: functional. Its effect is an event of round 2. [D7, P10, P3, E2, H1]
3. Applied and settled: Bar is dead, and `protected(Lle, any)` is not live, its condition having failed. The round has produced an event (step 2), so the state is not saturated and nothing standing is read of it. Lle is, in passing, sober with a dead host; `lle`'s clause is not asked. [E3, A7, T5, E2]

**The execution, round 2** (copy `c2`; event: the creation of `m`)

4. `m` is created and settled: one field on every player but Min, whose source `min` functions, Min not being under it. Every player but Min is droisoned, Lle and Sca among them; `lle` and `sca` are suspended. [P3, A8, A9, A5, A6]
5. Round 2 produces no events: the state is saturated. What stands is read of it: Lle's host is dead, but `lle` does not function, so its clause gives nothing. The step ends with Lle alive. [E2, L46]

**That night**

6. `lle`'s nightly choice comes up. It presents, so Lle is woken and chooses; the effect is judged not functional and is not applied. Nobody dies of it. [P1, P3]

**(a) The dusk of day d+1**

7. `m` was still in force at that day's execution, and expires at dusk, a step of its own. Settled: nobody is droisoned by it, and `lle` functions. Nothing was opened: the state is saturated. [D4a, A7, A8, L3, E2, H4]
8. Read of the saturated state: `lle` functions and its host is dead. The clause was delayed, not missed: it gives `Kill(Lle, lle)`, the event of the next round. [E2, L47, V2]
9. The kill is resolved on that state: no protection is live, nothing replaces it. `Die(Lle, lle)`. It opens `sca`'s occasion, judged on the same copy: Sca is not droisoned, so `sca` is functional, and five or more players who are not Travellers are alive. Its effect, `Change(Sca, Lleech)`, is an event of the round after. [K2, K4, K5, D7, P10, P3, H5; the Scarlet Woman's row in 9.1]
10. `sca` is replaced, Sca's character is the Lleech, and `ll2` is created; her alignment is as it was, and the telling is pending. The state is saturated with `ll2` functional. That no Demon lived for a round is not read. [E5, L14, N4, P11, E2]
11. That night `ll2`'s choice of a host comes up and is judged functional: the host is poisoned, and Sca cannot die while they live. [S4, P1, P3]

**(b) Lle is executed on day d+1**

12. `m` is still in force at the execution. `Execute(Lle)` carries `Kill(Lle, execution)`, resolved on that copy: no protection is live, and `lle` does not function. `Die(Lle, execution)`. [D4a, D5, K2, K4, K5]
13. It opens `sca`'s occasion, judged on the same copy: Sca is droisoned by `m`, so `sca` is not functional. The effect is not applied, and nothing later makes it happen. [D7, P10, P3, L23]
14. The step ends with no living Demon. [E2] ∎

## If the new Lleech picks the Minstrel as her host

In (a) she chooses at night after the music has ended, and sober. Her choice is applied: the Minstrel is poisoned for the rest of the game, and nothing else. There is no loop, because the music is no longer in force for her poison to hold down, and a poisoned Minstrel starts none. [P3, A9]

A new Lleech choosing a host while drunk from the music does not arise here any more. Where it does arise, the choice is made not functional and is used up: she has no host, then or later. [P1, P3, L12]

## At the table

- At the execution the Storyteller announces that the Baron is executed and dies, and nothing else. Everyone but the Minstrel is drunk through tonight and all of tomorrow.
- Tonight the Lleech is woken and chooses as usual. Nobody dies.
- Tomorrow the Lleech has no protection. If the town executes it, the game ends: the Scarlet Woman is drunk too and cannot take over.
- If the town does not, the Lleech dies as night falls, when the music stops. The Scarlet Woman is sober by then and becomes the Lleech if five or more are alive; she picks a host that night, and it works.
- For evil, the price of a dead host under a Minstrel is a night without a kill and one exposed day, not the Demon on the spot.

## Remarks: what would change the result

- **Reading the clause in passing.** In the moment of step 3 the Lleech is sober with a dead host. A draft read the clause there: the Lleech died at the execution, and the Scarlet Woman, judged before the music, became a drunk Lleech whose choice of a host was wasted. R56 rejects this: a standing condition is read only where the step comes to rest.
- **The clause as a trigger.** If "you die if your host is dead" fired once, on the host's death, a Lleech drunk then would never die of it. But a trigger is judged before its event (P10), where this Lleech was sober; to spare it one would have to judge triggers after what their event sets off, and then the Sweetheart saves the Grandmother in Proposition 50.
- **The Minstrel stops early.** If the Minstrel dies or is droisoned before the dusk of day d+1, the music is out of force at once, and the Lleech dies where that step comes to rest. So executing the Minstrel tomorrow kills the Lleech too, and the Scarlet Woman, sober again, takes over if five or more were alive just before.
- **Fewer than five alive at dusk tomorrow, in (a).** The Scarlet Woman does not change and no Demon is left.

## From the almanac

- Lleech: "You die if & only if they are dead."
- Lleech, example: "The Courtier poisons the Lleech. The Psychopath kills the Farmer, but the Lleech doesn't die because the Lleech has no ability."
- Minstrel: "When a Minion dies by execution, all other players (except Travellers) are drunk until dusk tomorrow."
- Scarlet Woman: "If there are five or more players just before the Demon dies… the Scarlet Woman immediately becomes the Demon, and the game continues as if nothing happened."
- Lleech: "If a Lleech is created mid-game, they poison a player that night."
