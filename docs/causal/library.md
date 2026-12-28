# Library

Results that follow from [theory.md](theory.md) and are cited by the [propositions](propositions/README.md). Each is stated once here and used by label.

Unless a result says otherwise, x is real (not a phantom). L1, L6, L7 and L9 hold for phantoms too.

## What an edge transmits

| Source is… | Bound child | Semi-bound child | Unbound child |
|---|---|---|---|
| Suspended by droison | Dormant | Unaffected | Unaffected |
| A husk | Gone | Unaffected | Unaffected |
| Gone | Gone | Gone | Unaffected |
| A phantom | Phantom | Phantom | Phantom |
| Functional when a lapsing phantom's occasion comes up | Gone | Gone | Gone |

Rows 1 to 3 are A5 and A2; row 4 is A6a; row 5 is the lapse of P3.

## Functioning

**L1 (a bound child needs its source).** If x is bound and not kept by the dead (A2: `¬KeptByDead(x)`, or its holder is alive), `Functional(x,t) → Functional(source(x),t)`.
*Proof.* `Functional(x)` gives `Instantiated(x)`, `¬Suspended(x)` and `¬phantom(x)`. By A2, `Instantiated(source) ∧ ¬Husk(source)`. By A5, `¬Suspended(source)`. By A6a, `¬phantom(source)`. By A6, `Functional(source)`. ∎

**L2 (escape).** If x is semi-bound, `Functional(x,t) ↔ Instantiated(source(x),t) ∧ ¬Replaced(x,t) ∧ ¬Husk(x,t) ∧ ¬(Droisoned(holder(x),t) ∧ ¬ignoresOwnDroison(x))`. `Functional(source(x),t)` does not occur.
*Proof.* Unfold A6 with A2 and A5; the second disjunct of A5 is false for a semi-bound instance. ∎

**L3 (printed).** Let x be printed, created, not replaced, with `character(holder(x),t)` equal to x's character. Then `Instantiated(x,t)`, and `Functional(x,t) ↔ (alive(holder(x),t) ∨ worksWhenDead(x)) ∧ ¬(Droisoned(holder(x),t) ∧ ¬ignoresOwnDroison(x))`.
*Proof.* `Instantiated(x,t)` is A2 for a printed instance. By A4, `¬Husk(x,t) ↔ alive(holder(x),t) ∨ worksWhenDead(x)`. By A5, `Suspended(x,t)` reduces to its first disjunct. Apply A6. ∎

**L4 (bound).** Let x be bound, created and not replaced, and not kept by the dead (A2: `¬KeptByDead(x)`, or its holder is alive). Then `Functional(x,t) ↔ Functional(source(x),t) ∧ (alive(holder(x),t) ∨ worksWhenDead(x)) ∧ ¬(Droisoned(holder(x),t) ∧ ¬ignoresOwnDroison(x))`.
*Proof.* By A2, `Instantiated(x) ↔ Instantiated(source) ∧ ¬Husk(source)`. By A5, `¬Suspended(x) ↔ ¬(Droisoned(holder(x)) ∧ ¬ignoresOwnDroison(x)) ∧ ¬Suspended(source)`. By A4, given `Instantiated(x)`, `¬Husk(x) ↔ alive(holder(x)) ∨ worksWhenDead(x)`. x is real, so its source is real (A6a). Collect into `Functional(source)` by A6. ∎

L2, L3 and L4 also hold with `Functional[S]` and `Droisoned[S]` for any field set S.

## Existence

**L6 (husks ignore droison).** Where no removal field (A11) is live, `Instantiated` and `Husk` of a real instance do not depend on the field set: `Husk[S](x,t) ↔ Husk(x,t)` for every S.
*Proof.* A2 and A4 for a real instance read token state, `Created`, `Replaced`, `Removed` and the same two predicates of its source; by A0 the recursion ends at a token. None reads `Droisoned`, and `Removed` is false of everyone by hypothesis. ∎

**L7 (gone cascades).** If `¬Instantiated(x,t)` and y is bound or semi-bound to x, then `¬Instantiated(y,t')` for every `t' ≥ t`. If `Husk(x,t)` and y is bound to x and not kept by the dead (A2), the same.
*Proof.* A2's `SourceSupports` fails for y at t in each case. A3 carries it forward. ∎

**L8 (a field dies with its source).** If `¬Instantiated(fieldSource(e),t)` then `¬Live(e,t')` for every `t' ≥ t`.
*Proof.* A7; A3. ∎

## Settling

**L9 (self-latch).** If e is live and `Functional[S∖{e}](fieldSource(e))`, then e satisfies A9 in any S that contains it.
*Proof.* `HoldsDown[S](e,e)`, a ring of one, so `SustainsItself[S](e)`: the third disjunct of A9's first clause. ∎

**L19 (a ring holds).** Let e1, …, en be live droison fields, each the only droison field on its target, where the target of ei is a player whose droison alone stops `fieldSource(ei+1)` functioning (indices round the ring). Then the set of all of them satisfies A9 for each of them; and if n is odd, no proper subset of them is stable.
*Proof.* In the full set each source is not functional, and removing ei frees the source of ei+1, so `HoldsDown(ei, ei+1)` all the way round: each sustains itself. In a proper subset no ring of `HoldsDown` closes, so each field must be in exactly when the one before it is out, which an odd ring cannot satisfy. ∎

**L10 (nothing live, nothing active).** If no field is live at t, `Active(t) = ∅` and no player is droisoned.
*Proof.* `S0 = ∅` and A9 is vacuous (A10). A8. ∎

## The table

**L13 (neighbours follow the seats).** After `Reseat`, `Join` or `Leave` at t, every standing field whose condition mentions neighbours is live at t for the targets the new order gives and for no others.
*Proof.* T3 defines neighbours from `order(t)`; T5 and A7 read the condition at t. ∎

**L14 (a change of character keeps the side).** After `Change(p, c, t)`, `alignment(p,t) = alignment(p,t−1)`, whatever the default of c's type.
*Proof.* E5; N1. ∎

**L15 (a droisoned permission registers truly).** If the source of `mayRegister(p, aspect, V)` is not functional at t and the field is not kept by self-consequence, every reading of that aspect of p at t is the truth.
*Proof.* A9 puts the field out of the active set; G3. ∎

## Belief

**L16 (the believer does not learn).** If p holds a presenting believing instance x, no protocol event addressed to p names `character(p)`, and `shown(p) ≠ character(p)`.
*Proof.* Y1 replaces the telling of N4 with "you are g"; the only instances of p's that present besides x are phantoms (Y1, A6a), which run their own abilities' protocols (L5a). Y4. ∎

**L17 (nested belief).** Let x be a believing instance with constraint K, and let g be a character with K(g) whose ability is believing with constraint K'. Then selecting g is permitted, the Storyteller then selects g' with K'(g'), and `shown(holder(x)) = g'`, whether or not K(g').
*Proof.* Y2 makes K a condition on g alone, so g may be selected (Y1). The phantom y of g presents (A6), so its `onInstantiation` runs (P1) and, being a believing ability's protocol, selects g' and creates a phantom of it (Y1, A6a). Y3 gives `shown`. ∎

**L18 (a belief reaches nobody else).** No protocol event of a phantom is addressed to a player other than its holder.
*Proof.* By P7 such an event is an effect, applied only by a functional instance (P3); a phantom is never functional (A6). ∎

## Presentation

**L5 (same shape).** The protocol events of an occasion that runs, their kinds, their order, whom they are addressed to and the domain each content is drawn from, do not depend on `Functional(x, judged(o))` or on `phantom(x)`.
*Proof.* P1 produces them on `Presents` alone, in the form of the experiential, which reads no hidden state. P3 changes effects; P4 changes which member of the domain a `Tell` carries, never the domain. ∎

**L5a (nesting).** A phantom presents (A6), so its own occasions run by P1 in the form of its own ability's experiential, until it lapses (P3).

**L11 (a spent choice is not offered again).** If an occasion of x containing a once-per-game choice has run, no later occasion of x contains that choice, whether or not x was functional.
*Proof.* P1 sets `spent(x)` on `Presents` alone; E1. ∎

**L12 (once is once).** `onInstantiation(x)` runs at most once.
*Proof.* P1 requires `¬Met` and sets `Met`; E1. ∎

## Triggers and the night

**L20 (a trigger sees the state before).** If o is a triggered occasion of x opened by the event at t, whether its effect is applied depends on the state at `t−1` alone. In particular, for `onDeath(x)` with x not working when dead: the effect is applied iff x was functional while its holder was still alive.
*Proof.* P10 gives `judged(o) = t−1`; P3 applies the effect iff `Functional(x, t−1)`. At `t−1` the holder is alive, so A4 gives no husk. ∎

**L21 (later that night).** If a triggered occasion applies an effect at tick s of a night, every entry of the sheet that comes after s reads a state with that effect in it, and every scheduled occasion at those entries is judged of it.
*Proof.* S3 and E2 put the effect in the state at s. An occasion at a later entry comes up at some `t > s` and is judged at `t−1 ≥ s` (P2). ∎

**L22 (a trigger leaves nothing behind).** Everything an occasion o of x triggered at t does is done at t (P11, R78). So no state of x after t bears on it: x gone, a husk or suspended later that night undoes nothing and stops nothing. (Before R78 this lemma said that what was pending was carried out at x's place whatever x had become; nothing is pending now.)
*Proof.* P11: nothing is judged there and no state of x is read. The record is monotone (E1). ∎

**L23 (a trigger that missed has missed).** If `¬Functional(x, judged(o))` for a triggered occasion o, no later state of x makes any part of it happen.
*Proof.* P11 records `Pending` only at the trigger. `Met(o)` is set if x presented (P1), so o does not run again (E1); if x did not present, its event has still passed, and P9 opens o at that event's tick only. ∎

**L27 (a call needs the ability only at its place).** Let a text's "tonight" be a call that reads the record (P12). It happens, and what it tells is true, iff x is functional at the tick before its entry, whatever x was when the recorded event happened.
*Proof.* P2 judges the call at its entry; P3 and P4. The record is read as it stands (D6, E1). ∎

**L28 (a choice's consequences come before its effect).** If a `Choose` at tick t opens a triggered occasion whose effect droisons the chooser, the effect of that choice is not applied, unless it is an overriding kill (K7, L34), and the effects of choices made earlier in the same waking are.
*Proof.* The trigger's effect is in the state at t (P9, E2). The choice's own effect is a step taken at `t+1`, judged at t (P13): suspended (A5). Earlier steps were judged before t. ∎

## The day

**L24 (an execution need not be a death).** If `Execute(q, t)` with `¬alive(q, t)`, there is no `Died(q, execution)` for that execution, and it is the day's execution.
*Proof.* D5 makes the death conditional on `alive(q)`; D4 records `Executed` regardless and allows one a day. ∎

**L25 (the record does not follow the player).** Let an event of the day at tick s be recorded of p, and let a reading at `t > s` ask an aspect of whoever did it. If no permission lay on p at s, the reading is `truth(p, aspect, s)`, whatever p has become by t.
*Proof.* D6; G3 at s. ∎

**L26 (readings of one event are independent).** Two occasions that read the same recorded event of a player under a permission may come out differently.
*Proof.* Each is a reading of its own (G2); G4 has the Storyteller choose for each; G5 binds the aspects within one reading only. ∎

**L33 (a permission acts when the thing happened).** Let an occasion at t be told about an aspect of p at a recorded event of tick `s ≤ t`. It may be told a value other than `truth(p, aspect, s)` iff a permission on p for that aspect was in force at s.
*Proof.* D6 makes the reading at s and keeps it. G4 gives the Storyteller the choice while a permission is in force; G3 gives the truth otherwise. ∎

## Killing

**L29 (protection needs its source).** If the source of `protected(p, C)` is not functional and the field is not sustained by a ring, a kill of p with cause in C is not stopped by it.
*Proof.* A9 puts the field out of the active set; K2 acts only while it is in force. ∎

**L30 (stopped before replaced).** If a protection on p is in force against a kill, no occasion on that kill opens: a once-only replacement is not spent by it. Likewise, if one replacement answers a kill and p does not come to register as dead, another once-only replacement p holds is not spent by it.
*Proof.* K1 resolves K2 before K4; K4 opens occasions only for a kill not stopped, and runs only the one the Storyteller chose. P1 sets `spent` only when an occasion runs. ∎

**L31 (a redirected kill can still fail).** If a kill of p is replaced by a kill of q with the same cause, q dies iff that kill is not stopped by K2 or K3 on q and not replaced in its turn.
*Proof.* K4 makes the replacing kill a kill like any other; K5. ∎

**L32 (nobody died, nothing fired).** If a kill ends in `Survived` and its target does not come to register as dead, no `onDeath` occasion opens, and every reading of "died" or "the Demon killed" that day or night is unchanged by it.
*Proof.* K6; V2 records `Died` on `Die` only. ∎

**L34 (nothing set off by the choice stops an overriding kill).** Let x's kill override, and let x be functional when its choice of p is judged. If p is alive, p dies of it, whatever fields that choice created and whatever p holds.
*Proof.* K7 judges the kill with the choice, so a droison field created by the choice (D7) is not read. K2 has it skip K2 to K4. K5. ∎

**L35 (an escape that looks like a death uses up the others).** Let p hold two once-only replacements x and y of a kill of p, and let x's leave p registering as dead. If x answers a kill of p, then `spent(x)` and `spent(y)`. If y answers it, then `spent(y)` and `¬spent(x)`.
*Proof.* K4: only the chosen occasion replaces the kill. In the first case p registers as dead; y reads its own holder by registration (G2, G7), so its occasion runs and P1 sets `spent(y)`. In the second p does not register as dead, and L30 applies to x. ∎

**L36 (a seeming death is a death to every reader).** If a kill of p is answered by an escape that leaves p registering as dead, every occasion that names a death of p opens as it would on `Die(p)`, judged at the tick before, while `alive(p)` stays true.
*Proof.* K6 opens them on p coming to register as dead; P10. A4 and the win condition read truth (G7). ∎

## Overlapping triggers

**L37 (triggers on one event do not pre-empt each other).** Let o and o' be triggered occasions of different instances opened by the same event at t. Whether the effect of o is applied does not depend on the effect of o', even if that effect kills, droisons or changes the holder of o's instance.
*Proof.* Both are judged at `t−1`, the copy of the round the event is in (P10, L20, E2); P14 applies both together, in the round that follows. ∎

**L38 (dead by day, then executed).** If `Died(q, c, s)` at a tick s of day d and q is the player executed on day d, then `Executed(q)` is recorded, there is no `Died(q, execution)` of that day, and it is the day's execution.
*Proof.* D4a puts `Execute(q, t)` after s, so `¬alive(q, t−1)`; D5; L24. ∎

**L43 (an escape used by day does not answer the execution).** Let q hold exactly one once-only replacement x, and let x answer a kill of q at a tick s of day d. If q is executed on day d and nothing stops that kill, `Died(q, execution)`.
*Proof.* `spent(x)` from s (K4). D4a puts the execution after s, with q alive at the tick before; D5 carries its kill, which nothing replaces; K5. ∎

## Removal

**L39 (a removal that takes its own source does not hold).** Let x be bound to an instance z held by p, and let an applied effect of x create `e = noAbility(p) [x]` at t. Then x is gone from t on, e is live at no tick from t, and e makes no instance a husk at the end of any tick.
*Proof.* A11 (taking hold): x is bound to an instance of p's, so it is gone at t, and for good (A2, A3). Its field has a source that is not instantiated: not live (A7, L8). `Active ⊆ Live`, so e is never in force, and `Removed(p)` is not true by it (A4). ∎

**L40 (a grantor that returns grants afresh).** Let z be a standing-grant ability whose gift y is gone at t, with z functional at t and a recipient for the grant. Then a fresh gift is made at t, selected anew, and y is never instantiated again.
*Proof.* P5d; A3. ∎

**L41 (removal resets nothing of its own).** If a removal field on p lapses at t, each instance of p's that was a husk by it alone is the same instance at t, with `Met` and `spent` unchanged.
*Proof.* A11: a removed instance is a husk, not gone, and a husk is instantiated (A4). `Met` and `spent` are monotone (2.3). ∎

## Counting kills

**L42 (one escape, one kill).** Let p hold exactly one once-only replacement x of a kill of p, functional and unspent at `t−1`, and let two kills of p fall at t, neither stopped and neither overriding. Then `spent(x)`, one kill ends in `Survived`, the other in `Die`, and p is dead at t.
*Proof.* K1 resolves the two together and counts each as a time of dying. x's occasion is judged at `t−1` (P10) and replaces one of them, which the Storyteller chooses (K4). Nothing answers the other: K5. ∎

## Executions beyond the day's

**L44 (a further execution spends no day's).** If `Execute(q, t)` is made by D4b or D4c, the day's execution of the day it is of has already happened, and the next day's is not used by it. If q was alive at `t−1` and nothing stops or replaces its kill, `Died(q, execution, t)`.
*Proof.* D4b and D4c place it after the day's execution and say it is not one; D4 limits only the day's. D5, K5. ∎

**L45 (sobered, then executable).** Let x be a Mutant's ability held by p, not functional through a stretch in which p is mad about being an Outsider, and functional from a tick s with p still mad. Then no execution of p by x is possible in the stretch, and from `s + 1` the Storyteller may execute p.
*Proof.* The permission is an effect: none while x does not function (P3). D9 reads madness as it stands at each tick, so the condition holds at s with nothing owed to the past; D4, D4b, judged at the tick before (P13). ∎

## Standing clauses

**L46 (a standing clause reads only where the step comes to rest).** Let a standing clause of x give an event while its condition holds. If x does not function in the saturated state of a step, the clause gives nothing in that step, whatever x was on any round's copy, and whether or not its condition held on the way.
*Proof.* E2 reads a standing clause of the saturated state alone, and there x does not function. ∎

**L47 (a standing clause is delayed, not missed).** Let the condition of a standing clause of x hold from a step s on, x not functioning in the saturated state of s. At the first later step in whose saturated state x functions, the condition still holding, the clause gives its event.
*Proof.* E2 reads it at every saturation. It is no triggered occasion, so P11 and L23 say nothing of it. ∎

## Kept by the dead


**L48 (kept by the dead).** Let y be bound to x, both held by p, with `worksWhenDead(y)`, y created and not replaced, x instantiated, and no removal field on p. If p is dead at t, then `Instantiated(y,t)`, `¬Husk(y,t)`, and `Functional(y,t) ↔ ¬Suspended(y,t)` for a real y. A bound z of x's without the flag, or held by another player, is gone from p's death on.
*Proof.* x is a husk at t (A4), and `KeptByDead(y)` holds, so A2 supports y. A4 with the flag: y is no husk. A6. For z, `KeptByDead(z)` fails, so A2's support fails with `Husk(x)`, and A3 carries it forward. ∎


**L49 (a dead Sweetheart's drunkenness follows her ability).** Let `e = droison(p) [sw, none]` be made by the death of Swe, with `sw` her printed instance and e on no ring of fields (A9). At a tick t after the death: if Swe is droisoned, `e ∉ Active(t)`; if not, and `sw` is not replaced, `e ∈ Active(t)`. From a tick at which Swe's character changes, e is live at no tick.
*Proof.* `sw` works when dead (theory 9.1, R59), so it is no husk (A4) and is functional iff Swe is not droisoned (L3). A9 keeps e in force exactly when its source functions, there being no ring. A change replaces `sw` (E5), so e's source is not instantiated and e is not live (A7). ∎
