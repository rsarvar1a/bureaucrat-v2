# Theory

Draft 6. The definitions and axioms only. Why they are as they are is in [inspirations.md](inspirations.md); what follows from them is in [library.md](library.md); worked scenarios are in [propositions/](propositions/README.md).

Scope: instantiation, functioning, drunkenness/poisoning ("droison"), death, revival, character change, what an ability shows its holder, the table (seats, neighbours, life, Travellers), alignment, registration, characters whose holder believes they are another, how an occasion opens (by the sheet or by an event), the entries of the night sheet, the day (nominations, votes and their weights, executions, and the record they leave), killing: what stops a death and what takes its place, and what the Storyteller holds: a Fabled's or a Loric's ability, and the jinxes. Out of scope: madness, win conditions, beliefs. The order of the night sheet is data of the rulepack; this theory says what an entry of it is. This theory records what each player is asked, told and shown (section 8); what a player may believe as a result belongs to a separate layer, which reads the state and that record and writes nothing here.

## 1. Universe

| Sort | Variables | What it is |
|---|---|---|
| Player | `p, q` | A seat. The Storyteller is not a player: they have no seat, vote or nomination, are not counted among the living, and no ability may choose them. |
| Character | `c, g` | |
| Instance | `x, y` | One copy of one ability, held by one player, or by the Storyteller (R62: the Plague Doctor's gift, a Fabled's ability). As a holder the Storyteller is always alive and never droisoned. |
| Field | `e` | A standing effect with a source instance (or none) and a target player. |
| Occasion | `o` | One time an instance's ability comes up. |
| Event | | What a run is made of, one per tick. |
| Tick | `t` | `0, 1, 2, …`. Bookkeeping; no player observes ticks. |

## 2. State

### 2.1 Token state (primitive; changed only by events)

| Symbol | Meaning |
|---|---|
| `character(p,t)` | The character on p's token. |
| `alive(p,t)` | |
| `alignment(p,t)` | `good` or `evil` (section 12). |
| `seated(p,t)`, `order(t)` | Who holds a seat, and the circle they sit in (section 10). |
| `voteSpent(p,t)` | A dead player has used their one vote (section 11). |
| `registersAs(p,c,t)` | Shorthand for a reading of p's character that comes out as c (section 13). Roles and `Holds` read characters, types, alignments and life only through registration. |

### 2.2 Instance attributes (fixed at creation)

| Symbol | Meaning |
|---|---|
| `holder(x)` | |
| `source(x)` | The holder's token for a printed ability; another instance otherwise. |
| `binding(x)` | `printed`, `bound`, `semi` or `unbound`. |
| `worksWhenDead(x)` | "Even if dead". |
| `ignoresOwnDroison(x)` | "Even if drunk or poisoned". |
| `phantom(x)` | Its holder only appears to have it. |
| `lapsing(x)` | A phantom left by an empty gain (P3), which ends the first time its pretence could be noticed. |
| `pending(x)` | A phantom standing in for a grant not yet made (P5b), which the grant replaces or makes real. |
| `identity(x)` | (ability, holder, source, creating occasion). Names an instance across runs. |

### 2.3 Monotone records

`Created(x,t)`, `Replaced(x,t)`, `Lapsed(x,t)`, `spent(x,t)`, `Met(o,t)`, `Created(e,t)`, `Expired(e,t)`, and every protocol event that has happened.

The record of the game (section 17): `Died(p, cause, t)`, `Nominated(p, q, t)`, `Voted(p, n, t)`, `Executed(q, t)`; `Chose(p, o, answer, t)` and `Survived(p, cause, t)` (section 18).

### 2.4 Field attributes

`fieldSource(e)` (an instance or none), a target player, an optional expiry. A field is a droison field unless it is said to be of another kind: protection (K2), a vote's weight (D3a), a permission to misregister (G4), removal (A11).

### 2.5 Carried state

`Active(t)`: the set of fields in force. Part of the state (A10).

## 3. Derived predicates

| Predicate | Reading |
|---|---|
| `Instantiated(x,t)` | x exists. |
| `Husk(x,t)` | x exists, its holder is dead, and it does not work when dead. |
| `Suspended(x,t)` | x is held down by droison. |
| `Presents(x,t)` | x's protocol runs. |
| `Functional(x,t)` | x's effects happen and what it tells is true. |
| `Droisoned(p,t)` | p is drunk or poisoned. |
| `Live(e,t)` | e could be in force. |

| State of x | Condition |
|---|---|
| Gone | `¬Instantiated(x,t)` |
| Dormant | `Instantiated(x,t) ∧ ¬Functional(x,t)` |
| Functional | `Functional(x,t)` |

For a set S of fields, `Droisoned[S]`, `Suspended[S]` and `Functional[S]` are the same predicates computed as if S were the active set.

## 4. Instance axioms

**A0 (sources are well founded).** Following `source` from any instance reaches a token in finitely many steps.

**A1 (structure).** `Functional(x,t) → Presents(x,t) → Instantiated(x,t)`.

**A2 (instantiation).**

```
Instantiated(x,t) ↔ Created(x,t) ∧ ¬Replaced(x,t) ∧ SourceSupports(x,t)

SourceSupports(x,t):
  printed   character(holder(x),t) is x's character
  bound     Instantiated(source(x),t) ∧ (¬Husk(source(x),t) ∨ KeptByDead(x))
  semi      Instantiated(source(x),t)
  unbound   true

and, for a lapsing phantom x:  ¬Lapsed(x,t)

KeptByDead(x) ↔ worksWhenDead(x) ∧ holder(x) = holder(source(x))
```

A granted ability goes when its granter is a husk, with one exception, by ruling (R60): one that works when dead and is held by its granter's own holder stays. A dead Cannibal or Hermit keeps the Recluse's ability and loses the rest. A gift to another player still goes when the giver dies (R3), and a removal makes a husk of everything its player holds, kept or not (A4, A11).

**A3 (gone is permanent).** `Created(x,t) ∧ ¬Instantiated(x,t) → ¬Instantiated(x,t+1)`.

**A4 (husk).** `Husk(x,t) ↔ Instantiated(x,t) ∧ ((¬alive(holder(x),t) ∧ ¬worksWhenDead(x)) ∨ Removed(holder(x),t))`. `Removed` is A11: an ability taken away is as a dead player's.

**A5 (droison suspension).**

```
Suspended(x,t) ↔ (Droisoned(holder(x),t) ∧ ¬ignoresOwnDroison(x))
                ∨ (binding(x) = bound ∧ Suspended(source(x),t))
```

**A6 (presentation and functioning).**

```
Presents(x,t)   ↔ Instantiated(x,t) ∧ (¬Husk(x,t) ∨ PresentsDead(x,t)) ∧ ¬SuspendedFromAfar(x,t)
SuspendedFromAfar(x,t) ↔ Suspended(x,t) ∧ Suspended[Active(t) ∖ {droison fields on holder(x)}](x)
Functional(x,t) ↔ Presents(x,t) ∧ ¬Suspended(x,t) ∧ ¬phantom(x)
```

`PresentsDead(x,t)` is false except as Y6 allows. An ability held down by its holder's own droison presents, so that its holder cannot tell. One held down from afar (through a source another player holds, as the Demon's gift from a droisoned Boffin) does not: its holder is not the one deceived.

**A6a (phantoms beget phantoms).** `phantom(source(x)) → phantom(x)`.

## 5. Field axioms

**A7 (liveness).** `Live(e,t) ↔ Created(e,t) ∧ ¬Expired(e,t) ∧ (fieldSource(e) is none ∨ Instantiated(fieldSource(e),t)) ∧ Condition(e,t)`, where `Condition(e,t)` is true for a field with a fixed target, and for a standing field is its text's condition read of its target at t (T5).

**A8 (droison).** `Droisoned[S](p) ↔ ∃ e ∈ S`, a droison field on p. `Droisoned(p,t) ↔ Droisoned[Active(t)](p)`. One effect of one ability is one field, however many players it names: the Minstrel's "all other players are drunk" is one field on every one of them, as it is one reminder on the table, where the No Dashii's two poisoned neighbours are two. Such a field is on each player it names, and is in force or out of force as a whole (A9).

**A9 (stability).** A set S of live fields is *stable* at t iff for every live field e:

```
e ∈ S → fieldSource(e) is none ∨ Functional[S](fieldSource(e)) ∨ SustainsItself[S](e)
e ∉ S → ¬Functional[S](fieldSource(e))

HoldsDown[S](e,f)   ↔ e ∈ S ∧ f ∈ S ∧ ¬Functional[S](fieldSource(f)) ∧ Functional[S∖{e}](fieldSource(f))
SustainsItself[S](e) ↔ there are e = e1, …, en in S (n ≥ 1) with HoldsDown[S](ei, ei+1) for each i and HoldsDown[S](en, e1)
```

A field whose source does not function stays in force exactly when it lies on a ring of fields each holding the next one's source down. A ring of one is the *self-consequence* case: `Functional[S∖{e}](fieldSource(e))`. A field held down from outside any such ring is not sustained.

**A10 (settling).** Let `S0 = (Active(t−1) ∩ Live(t)) ∪ NewFields(t)`.

1. *Inertia.* Repeat: take the oldest live field that violates A9 for the current set and flip its membership. If no field violates A9, the set is `Active(t)`.
2. *Cycle.* If step 1 revisits a set, `Active(t)` is a set stable at t; if there are several, the Storyteller chooses (an event, E6).
3. *No stable set.* If none exists and the event at t applied a commitment's effect, that effect is withdrawn: the commitment has no effect (its protocol, `Met` and `spent` stand), and settling restarts without it. Otherwise the theory gives no ruling. No known state reaches this step: a ring sustains itself (A9).

*Age.* Fields are ordered by creation tick; within a tick, by target in seat order clockwise from the holder of their source.

**A11 (removal).** `field noAbility(p) [x, expiry]` ("has no ability") is a field, settled with the rest (A9, A10), so its source must function. `Removed(p,t)` iff one is in force on p at t. While it is, every instance p holds is a husk (A4), whatever its flags: it does not present (A6), so p is not called for it, and unlike a droisoned ability it deceives nobody. It is not gone: when the field lapses it is the same instance again, its `Met` and `spent` as they were. What was *bound* to it is gone, for good (A2, A3), as at its holder's death.

*Taking hold.* When a removal field is created by an effect that is applied (P3), the instances bound to p's are gone at that tick, before anything is settled. If the field's own source is one of them, the field is not live (A7) and is in force at no tick: the removal has happened and stands, the mark does not. This is where removal parts from droison. Droison suspends its source, which still exists, so the field can sustain itself (A9); removal ends its source, and an effect whose source has ended is over. When a removal field returns to force by settling, what is bound to p's instances is gone at that tick likewise, and settling is done again without it.

**A12 (marks).** `field mark(p, name) [x, expiry]` is a field that does nothing by itself. It is the reminder an ability leaves on the player its effect named: the Witch's cursed player, the Grandmother's grandchild, the Acrobat's choice, the player a Cerenovus made mad. It is made by an effect, so only if x functioned (P3), and it is live or not like any field (A7). Where a text speaks of "the player I chose", it is read of the players x's live marks of that name are on; a field of another kind may carry a name and be read the same way (the Lleech's poison is on its host). So a choice made while x did not function leaves nobody marked, and nothing later follows from it. What a text asks of the choice alone, made working or not (the Moonchild's), is read of the record instead (P1, D6). By ruling (R58).

**A13 (compound abilities).** An ability may be *compound*: beside its own occasions its description gives one or more **delegates**, each a description of its own. Where an instance x of a compound ability is created, at the rest of the step that created it (E2):

```
Functional(x)  →  for each delegate d:  new x_d [d, holder(x), x, semi, ignoresOwnDroison]
¬Functional(x) →  no delegate of x is made, then or later
```

For an instance created at setup that rest is the first of the game: the table is laid first, in any order, and nothing is judged while it is.

A delegate is an instance like any other. It lasts while x is instantiated, working or not (A2, L2); it is a husk with its holder (A4); its holder's droison does not suspend it (A5). Nothing is addressed to its holder for it and it tells nobody anything. Its occasions come up at x's entry on the sheet (S4). The fields that x and its delegates source are read by the occasions of any of them as their own (A12).

A delegate is how an ability keeps what it was made to know. "You start knowing" is then two things. The telling is x's own occasion, called at its entry and true only if x functions there (P4). The reminder is placed there by the delegate, whether or not x functions there. So an x that functions when made and is droisoned at its entry may be told anything and has its reminder; an x that does not function when made has none, whatever it is told and however sober it is later, and nothing follows from one. What the reminder is of where the telling is false is the delegate's own text: the player truly meant (the Grandmother's grandchild, the Pixie's Townsfolk) or the player told (the Bounty Hunter's). A clause that acts on the reminder is x's own and needs x to function when it acts (P3). A delegate carries only what the Storyteller places for the ability. A choice its holder makes is protocol of x's own occasion, and what follows from it is judged there (P3): it is not kept for a time when x functions. By ruling (R64, R65, R66).

**A14 (the Storyteller as a holder).** An instance may be held by the Storyteller (section 1, R62). For such an x, `Husk(x)` and `Suspended(x)` are false at every tick, so x is functional exactly while it is instantiated (A4, A5): nothing kills, droisons or removes its holder. A Fabled or a Loric is a character no player is; its printed instance is created when the Storyteller puts it on the table and is gone when the Storyteller puts it away, at any tick. Its occasions are run as any other's are, every choice in them being the Storyteller's (E6), and a field it sources is a field like any other (A7 to A10). The Storyteller has no seat, so `holder(x)` names no player: a condition on it is false and an effect on it does nothing. Where its text counts days they are the game's, whenever x was created. By ruling (R62, R71).

## 6. Protocol and effect

An ability's **protocol** is what passes between the Storyteller and its holder. Its **effect** is what it does to the game. Its **experiential** is the form of its protocol: for each occasion, the sequence of protocol events and, for each `Ask` and `Tell`, a **domain** of well-formed answers or contents built only from public things (the players at the table, the characters on the script, fixed ranges).

Occasions: `onInstantiation(x)`, once; `night(x,n)`; `onDeath(x)`; `on(x, event)` for any event a role text names (a death, a nomination, a vote, an execution); others as role texts need. How each opens is P9.

**P1 (presentation).** An occasion o of x that comes up at t runs iff `Presents(x, judged(o)) ∧ ¬Met(o,t−1)`. When it runs, its protocol events must happen in full, in the form of x's experiential; `Met(o)` is set; `spent(x)` is set if the protocol contains a once-per-game choice.

**P2 (judgement).** `judged(o) = t−1` for an occasion opened by the clock or by another event; `judged(o) = t`, the saturated state of its step (E2), for `onInstantiation`. Within an occasion, each step is judged in its turn (P13).

**P3 (effect).** If `Functional(x, judged(o))` the effect is applied. Otherwise no field is created, no token state changes, and each instance the effect would have created is created as a lapsing phantom with the same holder, source and binding. A lapsing phantom y lapses when one of its occasions comes up at a tick judged with `Functional(source(y))`: that occasion does not run and `Lapsed(y)` is set. Until then it presents, whatever its source has been in between.

**P4 (truth).** For `Tell(p, content)` in occasion o of x: `content ∈ domain`, and `Functional(x, judged(o)) → Holds(content, judged(o))`. Where the antecedent fails the content is a *free slot*: this theory records the `Tell`, its addressee and its domain, and neither fills nor judges it. Free slots are filled, and any rule on their filling is stated, in the belief layer ([beliefs.md](beliefs.md)). No state of this theory depends on a filling.

**P5 (standing grants).** The grant of a "has" ability x is contingent on x: it is *made* in the first saturated state (E2) in which x is functional, and not before. Making it: the Storyteller selects (E6); a real instance, bound to x, is created for the recipient; the tellings its text gives follow (to others as effects, P7). A grant is not a commitment: it is not spent by a protocol run while x is not functional, and stays owed.

**P5b (the pretence before the grant).** If `onInstantiation(x)` runs while x is not functional, its protocol runs toward `holder(x)` alone: the Storyteller selects a g′ (E6), not held to the grant's constraint, and they are told it. If the recipient of the grant is `holder(x)`, `new y′ [g′, holder(x), x, bound, phantom, pending]`, which presents (A6). If the recipient is another player, nothing is created and that player is shown nothing.

**P5c (making a grant over a pretence).** When the grant is made (P5) with selection g and a pending phantom y′ of x exists: if g = g′, y′ becomes the granted instance (`phantom` and `pending` are cleared; its `Met` and `spent` stand); otherwise y′ is `Replaced` and the granted instance is fresh.

**P5a (a grant follows whom it names).** Where a grant names its holder by a description ("the Demon"), the description is read at each tick (T5), of an alive player. The granted instance is instantiated only while its holder meets the description; a player who comes to meet it and holds no such instance is granted a fresh one, selected anew (E6).

**P5d (a grant is owed again).** If the granted instance of a standing grant of x is gone, x is not, and the grant has a recipient (P5a), the grant is owed again: in the first saturated state (E2) in which x is functional with no granted instance of its own, it is made as in P5, selected anew (E6), a fresh instance, the tellings again (P6a). So an ability that was removed and has returned (A11) grants afresh, and what it grants need not be what it granted before. This is not `onInstantiation` run again (L12): nothing else of x is reset.

**P6 (standing selection).** A standing grant's selection (which ability) carries a constraint from its text ("a not-in-play good character's"). The selection is kept while the constraint holds. In the first saturated state (E2) in which it fails, the granted instance is `Replaced` and the Storyteller selects again (E6), creating a fresh instance by P5, unused.

**P6a (standing knowledge).** Where a grant's text has players know its selection ("you both know which"), every selection made (P5, P5a, P6) is told to those players, truly, subject to P8.

**P7 (what others are shown is an effect).** An ability's protocol is what is addressed to its holder. An `Ask` or `Tell` it addresses to any other player is part of its effect (P3): it happens only if the instance is functional. So a droisoned ability shows other players nothing, and a phantom never does.

**P8 (no news, no telling).** A `Tell` may be omitted where the belief layer says it would change nothing for its hearer ([beliefs.md](beliefs.md), B4).

**P9 (how an occasion opens).** An occasion is *scheduled* or *triggered*. A scheduled occasion (`night`, `firstNight`, a point of the day) comes up at its instance's entry on the night sheet (S1), or at that point of the day. A triggered occasion (`onDeath`, `on(x, event)`) comes up at the tick of the event that opens it, wherever in the night or the day that is. It does not wait for an entry on the sheet, and having an entry there does not make it scheduled.

**P10 (a trigger is judged before its event).** For a triggered occasion o opened by the event at t, `judged(o) = t−1` (P2). An ability opened by its own holder's death is judged of a living holder; whether its holder was droisoned is read at `t−1`, and nothing that happens later changes whether the trigger fired.

**P11 (a trigger is resolved in the tick of its event).** Everything a triggered occasion does, it does at the tick of the event that opened it (P9). No part of it waits for a place on the sheet: telling a player who they now are, showing the evil players each other, and the choice the Barber's death gives the Demon all happen at that tick, and a choice among them is an event of it (E6), so the step is not finished until the choice is made. What x becomes afterwards (a husk, droisoned, gone) is not read, because nothing of the trigger is left to read it (E1). If the trigger was not functional when judged, nothing is done, nothing is addressed to anyone else (P7), and no later state changes that. Where the sheet gives x a place, that place is a reminder (S2). (R78, which set aside the earlier reading, in which such a part was left pending and carried out at x's place.)

**P12 (what needs the ability at night is a call).** Where a text has something happen "tonight" that needs the ability to be working at night (the Bounty Hunter learning a new player, the Mezepheles turning the player who said the word, the Moonchild's kill, the Gossip's, the Juggler's count, the Princess stopping the Demon), that part is a scheduled occasion at x's place on the sheet, judged there (P2), whose condition reads the record of what happened earlier (D6). It is not part of any trigger. The role says which a text is (section 9, [triggers.md](triggers.md)).

**P13 (each step is judged when it is taken).** An occasion is a sequence of steps: each `Ask` with its `Choose` is a step, the effect that follows a choice is a step taken in the tick after it, and each `Tell` is a step. A step taken at tick t is judged at `t−1`; `judged(o)` in P1 to P4 is read of the step in hand. Whether the occasion runs at all (P1) is judged once, when it opens. So what a choice sets off (D7) is in the state before that choice's own effect is judged, and choices made earlier in the same waking stand. The one exception is a kill whose text overrides whatever would stop it (K7).

**P14 (triggers on one event share its round).** All the triggered occasions that the events of one round open are judged on that round's copy (E2, P10), and their effects are applied together, in the round that follows. What those effects set off in turn is judged a round later still, and does see them. None of them sees the effect of another, and none is undone by it: the event stands whatever they do to the player who made it. Two that kill each other's holders both kill. Two that act on one player both apply (two curses on one nominator are two kills, K1). An execution is never among them: whatever causes it, it falls at the boundary of the day (D4a), after them. Where one leaves the Storyteller a choice that another fixes, the choice agrees with it.

**P15 (an ability is used on its occasion and no other).** A scheduled occasion opens where the text puts it and nowhere else. "Each night" is every night; "each night\*" is every night but the first; "on your 1st night" is the first night the instance has, counted from when it was made (a Widow the Pit-Hag makes on the third night chooses on the third); "each day" is by day. One occasion opens once: an ability called tonight is not called tonight again, whether its holder chose or declined (P1). Nothing is used while the table is laid, except what an ability does or chooses on being made (S4, R67). A dead player's ability that does not work when dead is not called at all (A6). At night an ability is called at its place on the sheet: not while a place before it is still owed, and not once a place after it has been called (S5). A step that asks for an ability outside its occasion is not a step of the game: it is refused, and nothing of it happens, no choice is recorded and nothing once-only is spent.

**P16 (what is chosen is what the words allow).** A `Choose` is of something its text allows: an alive player, a dead one, not yourself, a good character, a neighbour. Where a text has one call choose several players ("choose 2 players", "choose 3 players"), they are different players, also where the several are taken one after another at the one call (the Shabaloth's two); a choice may fall on a player chosen at another place of the call only where the text makes them roles of different kinds that one player can fill (whoever calls with the Doomsayer, and whoever is to die: a reading of "a player of their own alignment", not a ruling). A choice that has to be made is made; one the text makes optional ("you may", "once per game") may be declined, and declining is the occasion's use (P15) and spends nothing. The Storyteller's choices inside a step (D7) are held to the same words: one that is not allowed is not taken, and the choice stays open. As with P15, a call whose choices are not allowed is refused whole.

## 7. Events

A **run** is an initial state and a sequence of events. The state is the token state, the instances and fields created so far with their monotone records, and `Active`. The step is a function of state and event.

Protocol events, each addressed to one player: `Wake(p)`, `Ask(p, question)`, `Choose(p, answer)`, `Tell(p, content)`.

**E1 (permanence).** The records of 2.3 are monotone.

**E2 (a step saturates).** A step takes the settled state and one *happening*: an event from outside (a player's choice, a Storyteller's act, a nomination, a vote, a point of the clock or an entry of the sheet coming up) or something an earlier step left due (the effect that follows a choice, P13; the day's execution, D4a). The happening is the event of the first round. Each round:

1. *Copy.* The settled state as the round begins is the round's copy.
2. *Judge.* Every occasion the round's events open (D7) is judged on the copy (P10): whether it runs (P1), whether its effect is applied (P3), and every condition, reading and count its text makes. A kill among the round's events is resolved on the copy (K1 to K5): what stops it, what may prevent it, what replaces it; it ends in the same round.
3. *Apply.* The round's events are applied together: records, changes to tokens, fields created, removals taking hold (A11). Where two of them cannot both stand, the Storyteller chooses which does (E6).
4. *Settle.* Instances are recomputed and fields settled (A2 to A10).
5. *Next.* The events of the next round are the effects of the occasions judged in 2, and what the round's kills came to that is itself an event (a replacing kill, a player coming to register as dead).

When a round produces no events the state is *saturated*: the step has come to rest. What stands is read then and only then, of the saturated state itself:

- Grants owed are made, and `onInstantiation` is run for whatever presents and has not met it (P1, P2, P5, P5d), settling again after each, until nothing runs.
- A *standing clause* is a condition in an ability's text that gives an event for as long as it holds ("you die if your host is dead"; the Acrobat's death while their chosen player is droisoned). If its ability functions and its condition holds in the saturated state, it gives that event, at most once in a step. Those events are the next round's, and the rounds go on.

A standing clause is never read of a state the step only passes through. If what one happening sets off leaves its ability not functioning, it gives nothing, however briefly its condition held on the way (by ruling: a Lleech whose host's execution starts the Minstrel's music is drunk where the step comes to rest, and does not die). It is not a trigger and cannot miss (P11): it gives its event at the first later step in whose saturated state its ability functions and its condition holds (that Lleech dies when the music ends). Fields are not standing clauses: they are state, settled in every round, and a kill reads them on its round's copy. Where a text lets the Storyteller act on a standing condition (the Mutant, a Cerenovus's madness, the Yaggababble's saying), the act is a happening of its own, and so is made of a saturated state already.

The step ends when the saturated state gives nothing. So what one happening sets off is ordered by cause, and by nothing else: events with a common cause fall together and do not see each other (P14), and a consequence sees everything its cause did. No time passes inside a step: no expiry falls due, no entry comes up, and whether a team has won is read only when the step has ended. "The same tick", said of an event and what it carries or resolves to, is the same round; `t−1`, said of a triggered occasion, is the copy of the round its event is in. An explicit "then" in an ability text starts a new round.

**E3 (death).** `Die(p,t)` sets `alive(p)` false. Death triggers are occasions judged at `t−1` (P2, P10), and come up at t (P9).

**E4 (revival).** `Revive(p,t)` sets `alive(p)` true, clears `voteSpent(p)`, marks every husk held by p `Replaced`, and creates a fresh printed instance for p's character.

**E5 (character change).** `Change(p,c,t)` marks p's printed instance `Replaced`, sets `character(p)` to c, and creates a fresh printed instance. It leaves `alignment(p)` as it was (N1).

**E6 (choices are events).** Every choice is an event: a player's pick, the Storyteller's pick where a role says so, a set chosen on a cycle (A10), a selection (P5, P5b, P6, Y1). Given its events, a run is determined, up to the fillings of its free slots (P4). A choice that a step turns on (whom a trigger of that step acts on, which of two things an ability does) is an event of that step's own tick: until it is made the step is unfinished, and no step follows an unfinished one (P11).

## 8. Observation

- `Observes(p, event)`: the protocol events addressed to p.
- `View(p, run)`: the sequence of events p observes, in order, with no ticks, no instance identities and no `phantom` flag.
- Two runs are *indistinguishable to p* iff p's views of them are equal.
- A view carries the contents this theory fixes and the free slots as slots. With the belief layer's fillings it is what p actually heard.

## 9. Roles

`new y [ability, holder, source, binding, flags]` creates an instance. `field droison(q) [source, expiry]` creates a field. The protocol column happens whenever the occasion runs (P1); the effect column only if the instance is functional (P3).

### 9.1 Protocol and effect

| Role | Flags | Occasion | Protocol | Effect |
|---|---|---|---|---|
| Alchemist | | onInstantiation | The Storyteller chooses a Minion ability m. `new y [m, holder(x), x, bound]` (a standing grant, made when x first functions: P5, P5b, P5c). `Tell(holder(x), "you have m")`. | |
| Boffin | | onInstantiation | The Storyteller chooses a not-in-play good ability g. `new y [g, the Demon, x, bound, ignoresOwnDroison]` (made when x first functions: P5, P5b; owed again if the gift is gone: P5d). `Tell` the Demon; `Tell` holder(x) unless x is itself held through an Alchemist (jinx). | |
| Philosopher | once | night | `Wake`, `Ask`; holder(x) chooses a good character g. | `new y [g, holder(x), x, semi]`. Standing (T5): `field droison(q) [x, none]` for every player q who registers as g, then or later. |
| Poisoner | | night | `Wake`, `Ask`; holder(x) chooses p. | `field droison(p) [x, next dusk]`. |
| Preacher | | night | `Wake`, `Ask`; holder(x) chooses p. | If `registersAs(p, Minion)`: `field noAbility(p) [x, none]`, a removal (A11); `Wake(p)`, `Tell(p, "the Preacher chose you")` (P7). |
| Courtier | once | night | `Wake`, `Ask`; holder(x) chooses a character c. | `field droison(q) [x, 3 nights and 3 days]` for one player q with `registersAs(q,c)`; if there are several, the Storyteller chooses which (E6; almanac). |
| Sailor | | night | `Wake`, `Ask`; holder(x) chooses an alive p. | The Storyteller chooses q ∈ {holder(x), p}. `field droison(q) [x, dusk]`. "You can't die" is a protection field (out of scope). |
| No Dashii | | standing | | `field droison(q) [x, none]` for each of the two nearest Townsfolk neighbours q. The kill is out of scope. |
| Sweetheart | worksWhenDead | onDeath (triggered) | | At once: the Storyteller chooses p. `field droison(p) [x, none]`. The ability works when dead, so the field has a working source while the dead Sweetheart is sober and is still the Sweetheart (R59). Its entry on the sheet is a reminder (S2). |
| Scarlet Woman | | on(`Die(q)`), q registering as a Demon (triggered) | | At once, if five or more players who are not Travellers were alive at `t−1`: `Change(holder(x), character(q))`, and `Tell(holder(x), "you are c")` at that tick (N4, P11); its place on the sheet is a reminder. Where the Imp's self-kill opens it too, she is the Minion who becomes the Imp (P14). Jinxed with the Fang Gu and the Al-Hadikhia: where hers would make a second Demon beside theirs, hers is not applied. |
| Barber | | onDeath (triggered) | | At the tick of the death the Demon may choose two players, neither another Demon; `Change` each to the other's character (P11, R78). Its place on the sheet is a reminder. |
| Hatter | | onDeath (triggered) | | At the tick of the death each Minion and Demon may choose a character of their own type; `Change` each to it (P11). Its place on the sheet is a reminder. |
| Poppy Grower | | standing; onDeath (triggered) | | Standing: the Minion and Demon tellings of the first night are not made. onDeath: they are made at the tick of the death (P11); its place on the sheet is a reminder. |
| Bounty Hunter | compound | onInstantiation; night, not the first | `Tell` an evil player. At night: `Tell` another, if the player marked `known` has died. | A call that reads the state (P12): judged at its place on the sheet, not at the death. Its delegate (A13) marks the player told `known`, evil or not, and moves the mark to the next one told. |
| Witch | | night; on(`Nominate(p, ·)`) by the chosen p, the next day (triggered) | `Wake`; `Ask`; `Choose` of a player p. | At the nomination: `Kill(p, x)` in its tick (P14); the nomination stands. Not while only three players are alive. |
| Golem | once | on(`Nominate(holder(x), q)`) (triggered) | | If q does not register as a Demon: `Kill(q, x)` in the tick of the nomination (P14). |
| Assassin | once | night, not the first | `Wake`; `Ask`; `Choose` of a player p, or of none. | `Kill(p, x)`, which overrides (K2) and is settled at the choice (K7). |
| Choirboy | | night, not the first | If `Died(k, y)` is of tonight, with k the King and y a Demon's ability: `Tell` the player who holds y. | A call that reads the record (P12): judged at its place on the sheet, not at the kill. |
| Mezepheles | | onInstantiation; night | `Tell` a word. | At night, if a good player has said it (the first only): `Turn(p, evil)`. A call that reads the record (P12). |
| Moonchild | | on(`Learns(holder(x), dead)`) (V5, V6); night | Publicly chooses an alive player q. The choice is protocol: it is made and recorded whether or not x functions. | At night, a call: if q registered as good when chosen (D6), `Kill(q, x)`. |
| Princess | | the night after holder(x)'s first day | | If `Nominated(holder(x), q)` and `Executed(q)` are of that day, q ≠ holder(x): `field protected(p, {a Demon's ability}) [x, dawn]` for every p. A call that reads the record (P12): x must function when the kill lands (K2), not at the execution. |
| Klutz | | on(`Learns(holder(x), dead)`) (triggered; V5, V6) | Publicly chooses an alive player q. | At once: if q registers as evil, the holder's team loses (out of scope). |
| Goon | | on(`Chose(p, o, holder(x))`), p waking to use their own ability; the first each night (triggered) | | At once: `field droison(p) [x, next dusk]`; `Turn(holder(x), alignment(p))`. |
| Monk | | night, not the first | `Wake`, `Ask`; holder(x) chooses p ≠ holder(x). | `field protected(p, {a Demon's ability}) [x, dawn]`. |
| Devil's Advocate | | night | `Wake`, `Ask`; holder(x) chooses an alive p, not last night's. | `field protected(p, {execution}) [x, next dusk]`. |
| Soldier | | standing | | `field protected(holder(x), {a Demon's ability}) [x, none]`. |
| Fool | once | on(`Kill(holder(x), ·)`) (triggered) | | The kill is replaced by nothing (K4). |
| Mayor | | on(`Kill(holder(x), ·)`) at night (triggered) | | The Storyteller may replace it by a kill of another player q, same cause (K4). |
| Pacifist | | standing | | `field mayPrevent(q, {execution}) [x, none]` for each q who registers as good. |
| Bureaucrat | | night | `Wake`, `Ask`; holder(x) chooses p ≠ holder(x). | `field voteWeight(p, 3) [x, next dusk]`. |
| Thief | | night | `Wake`, `Ask`; holder(x) chooses p ≠ holder(x). | `field voteWeight(p, −1) [x, next dusk]`. |
| Virgin | once | on(`Nominate(p, holder(x))`) (triggered) | | If p registers as a Townsfolk: p is the day's execution. Nominations close at once, and `Execute(p)` follows at the boundary (D4, D4a). |
| Town Crier | | night, not the first | `Wake`; `Tell` yes or no. | True iff some `Nominated(p, ·)` of today has p registering as a Minion, read as at the nomination (D6). |
| Flowergirl | | night, not the first | `Wake`; `Tell` yes or no. | True iff some `Voted(p, ·)` of today has p registering as a Demon, read as at the vote (D6). |
| Undertaker | | night, not the first | `Wake`; `Tell` a character, or nothing. | The character of the q with `Died(q, execution)` today, read as at the death (D6); nothing if there is none; if several, one of them, the Storyteller choosing (D4b). |
| Mutant | | standing | | While holder(x) is mad about being an Outsider (D9): the Storyteller may execute them, by day as the day's execution (D4), after it or at night as a further one (D4b). |
| Cerenovus | | night | `Wake`, `Ask`; holder(x) chooses p and a good character c. | `Wake(p)`, `Tell(p, "be mad about being c")` (P7). Through the next day and the night after it, while x functions and p is not mad about being c (D9): the Storyteller may execute p (D4, D4b). |
| Butcher | | standing, by day | | After the day's execution: holder(x) may nominate once more (D4c). |
| Heretic | worksWhenDead | standing | | Standing field on the win condition (out of scope). |
| Investigator | | onInstantiation | `Tell(holder(x), two players and a Minion character)`. True if x is functional (P4): one of the two registers as that Minion. | |
| Professor | once | night | `Wake`, `Ask`; holder(x) chooses a dead p. | If p is a Townsfolk: `Revive(p)`. |
| Pit-Hag | | night | `Wake`, `Ask`; holder(x) chooses p and a character c. | If c is not in play: `Change(p,c)`. If it is, nothing (almanac). |

### 9.2 Experientials

| Ability | Occasion | Experiential |
|---|---|---|
| Empath | each night | `Wake`; `Tell` a number in {0, 1, 2}. |
| Investigator | onInstantiation | `Wake`; `Tell` two different players other than the holder, and a Minion character on the script. |
| Dreamer | each night | `Wake`; `Ask` a player other than the holder and not a Traveller; `Tell` one good character and one evil character on the script. |
| Philosopher | night, until spent | `Wake`; `Ask` "use your ability?": no, or a good character on the script. |
| Philosopher, once it has chosen g | onward | The experiential of g, for as long as an instance or phantom of g presents (it nests: a Philosopher who chose Dreamer has the Dreamer's from then on). |

## 10. The table

**T1 (seats).** `order(t)` is a circle of the players with `seated(p,t)`. It changes only by `Join`, `Leave` and `Reseat`.

**T2 (direction).** `next(p, d, t)` is the seated player after p in direction d ∈ {clockwise, anticlockwise}. `nearest(p, d, φ, t)` is the first seated q ≠ p in direction d with φ(q,t); undefined if there is none.

**T3 (neighbours).** `neighbours(p,t) = {next(p, clockwise, t), next(p, anticlockwise, t)}`. "Alive neighbours", "Townsfolk neighbours" and the like are `nearest` in each direction, with φ read through registration (G2). With few players the two may be one player. `distance(p,q,t)` is the fewer of the steps from p to q in the two directions.

**T4 (seating events).**

- `Join(p, after q, c, a, t)` seats p next clockwise from q, alive, with `character(p) = c` and `alignment(p) = a`, and creates a printed instance for c.
- `Leave(p, t)` removes p from `order`, marks every instance p holds `Replaced`, and expires every field an instance of p's created, sourced or not. p's token is no longer read.
- `Reseat(p, q, t)` exchanges the places of p and q. Nothing else changes.

**T5 (standing things read now).** Whatever is defined by seats, life, character or alignment is read at the tick it is used. A standing field's target is not fixed when the field first arises: by A7 it is live for exactly those targets its condition holds of at t.

## 11. Life

**V1 (life states).** `life(p,t)` is `alive` if `alive(p,t)`; else `dead` if `¬voteSpent(p,t)`; else `dead, vote spent`.

**V2 (dying).** `Die(p, cause, t)` sets `alive(p)` false and records `Died(p, cause, t)`; cause ∈ {execution, exile, an instance x, the Storyteller}. "The Demon kills p" is `Died(p, x, t)` with x an instance of a Demon's ability. No ability and no rule of the day produces `Die` directly: each produces `Kill` (section 18), which may or may not end in a death.

**V3 (the dead stay).** A dead player is seated, holds their instances (as husks, A4), can be targeted, and is a neighbour unless the text says alive.

**V4 (the dead vote once).** A dead player's vote sets `voteSpent`. `Revive` clears it (E4): a player who dies again has their vote again. `voteSpent` is the one record of 2.3 that is not monotone.

**V6 (learning of a death).** `Learns(p, dead, t)` is the event of p coming to know they have died: the tick of the death if it happens by day, where the town sees it (an execution, or any other death in the day); dawn, when the night's deaths are announced, if it happened at night. It is what "when you learn that you died" names.

**V5 (acting after death).** An ability whose text has a step that follows its holder's death (the Klutz's choice, the Moonchild's) works when dead for that step. A step taken at the death itself (the Sage, the Ravenkeeper) needs no such thing: it is judged at the tick before (E3).

## 12. Alignment

**N0.** `alignment(p,t) ∈ {good, evil}`. At setup it is the default of the type of `character(p)`; a Traveller's is the Storyteller's choice at `Join` (E6).

**N1 (only a turn changes it).** `alignment(p)` changes only by `Turn(p, a, t)`. `Change`, `Die`, `Revive`, `Reseat` and droison leave it alone, so a player's alignment need not be their type's default.

**N2 (told on change).** `Turn(p, a, t)` with `a ≠ alignment(p, t−1)` includes `Tell(p, "you are a")`, unless the ability that turns them says they are not told.

**N3 (silence means no change).** Where an occasion could turn p and does not, p is told nothing, and the Storyteller must confirm, if asked, that a change would have been told. This is an exception to L5 by rule: the shape of such an occasion shows its outcome. An occasion that cannot turn anyone (the Barber's swap) makes no mention of alignment.

**N3a (a false turn may be told).** For a droisoned ability that could turn its holder, P4 leaves the telling free: the holder may be told a change that did not happen.

**N4 (told a new character).** `Change(p, c, t)` includes `Tell(p, "you are c")`, unless c is a character whose holder believes they are another (Y1), who is told that other.

## 13. Registration

**G1 (aspects).** A player has four aspects: `character`, `type` (that of the character), `alignment`, `life`. `truth(p, aspect, t)` is the token state. Holding an ability, and having woken to use one, are not aspects: a player who registers as a character does not register as having its ability (almanac, Recluse), so nothing that counts wakings is misled by them.

**G2 (readings).** A *reading* is one consultation of an aspect of p by an occasion of an instance, or by a rule of the game. Its result is `registers(p, aspect, reading)`. Role texts, `Holds` (P4), the conditions of effects and of standing fields (T5), and public counts are readings. An instance that reads its own holder makes a reading like any other: an ability is no oracle about the player who holds it.

**G3 (truth by default).** With no permission in force, `registers(p, aspect, reading) = truth(p, aspect, t)`.

**G4 (permission).** `field mayRegister(p, aspect, V) [x, expiry]` is a field, settled with the rest (A9, A10), so its source must function. While it is in force the Storyteller chooses, for each reading, a value in `{truth(p, aspect, t)} ∪ V` (E6). It acts at the tick of the reading, and a permission in force earlier or later does nothing to that reading. Where an ability looks back at something that happened, the reading is made when it happened, not when the ability is called (D6).

**G5 (one reading, one player).** Within a reading the aspects cohere: the registered type is the type of the registered character. Different readings are chosen independently.

**G6 (readings do not write).** Registration changes no token state. A2 to A6, T1 to T4, V1 to V5, N0 to N1 and the win condition read truth.

**G7 (life registers too).** A player may register as dead while alive, or alive while dead. The public mechanics of the day are readings: whether a player may nominate, whether they count toward the threshold, whether their vote is a dead player's. (Anyone may be nominated, dead or not.) A4 and the win condition read truth: an alive player who registers as dead holds no husks and still keeps the game going.

## 14. Believed characters

**Y1 (believing).** A *believing* ability x (the Drunk's, the Lunatic's, the Marionette's) has a constraint K on characters. In its `onInstantiation` protocol the Storyteller selects a character g with K(g) (E6); `new y [g, holder(x), x, semi, phantom]`, not lapsing; and `Tell(holder(x), "you are g")` stands in for the telling of N4.

**Y2 (the constraint is on the selection).** K is a condition on g, and on nothing that follows from g.

**Y3 (nesting).** If g's ability is itself believing, y presents (A6), so its own `onInstantiation` runs (P1) and selects again; its phantom is a phantom of a phantom (A6a). `shown(p,t)` is the selection at the end of the chain of believing instances p holds that present, or `character(p,t)` if there is none.

**Y4 (what the believer is).** `character(p)` and `alignment(p)` are unchanged by Y1. What p has been told they are is `shown(p)`; what p believes is not part of this theory.

**Y5 (how it ends).** The phantom is semi-bound: it lasts while x is instantiated, working or not (L2 does not apply to a phantom; A2 does). A `Change` of p replaces x, and N4 then tells p the truth.

**Y6 (a belief may outlive its holder).** A phantom of an ability whose holder would expect to go on after dying (it works when dead, or it has its holder only seem to die) may present while its holder is dead, at the Storyteller's choice (E6): `PresentsDead`. Nothing else held by a dead player presents.

## 15. Travellers

**W1.** A Traveller is a player whose character's type is seated and not dealt. They are players in every respect above. They are not counted where the setup counts players.

**W2 (arriving and leaving).** By `Join` and `Leave` (T4), at any tick. On `Leave`, what p held is gone (L7) and the fields it sourced are dead (L8).

**W3 (exile).** `Exile(p, t)` is `Die(p, exile, t)` for a Traveller. It is not an execution.

## 16. The night sheet

The sheet for a night is a sequence of entries, one per character that has one, with a few that are nobody's (dusk, the Minion and Demon tellings, dawn). Its order is data.

**S1 (entries).** The night runs the sheet's entries in order, each one tick. At the entry of character c, the scheduled occasion for this night of every instance x of c's ability comes up (P1), all at that one tick and each judged on the state before it (P2). Two instances of one ability are woken together: there is no order between them, and neither reads what the other does there. A Poisoner and an Alchemist with the Poisoner ability who choose each other are both poisoned, since each was working when both chose, and each poison then holds the other's source down (A9, Proposition 12; R79). Nothing is carried out at an entry on a trigger's behalf (P11).

**S2 (what an entry is).** For each ability, its entry is one or more of:

| Kind | What happens at the entry |
|---|---|
| `call` | A scheduled occasion comes up and is judged there (P2). |
| `reminder` | Nothing. The trigger did everything when it fired (P11); the entry is where the Storyteller checks that it was done. |

An entry that is only a reminder is not a waking of its character and is no occasion of it: the state of the ability at that point does not matter.

**S3 (events order the night, not the sheet).** A triggered occasion comes up at the tick of its event (P9), between entries or within one. By E2 the fields it creates are settled and the changes it makes are in the state at that tick, so every entry after it that night reads them, and no entry before it does.

**S4 ("you start knowing" is called).** `onInstantiation` of an instance created at setup comes up at its character's entry on the first night's sheet, and is judged there. It is a call of that night like any other (S5): owed at its place, made neither while the table is laid nor after that night. For an instance created later it comes up at creation (E2), except that a telling to its holder which the sheet gives an entry waits for that entry that night or the next (where exactly is not settled, R76). A delegate of the instance (A13) is made when the instance is; what it places (the Fortune Teller's red herring, the Evil Twin's twin, the Grandmother's grandchild, the Pixie's Townsfolk) is placed at the instance's entry on the sheet, at a tick just before the instance's own call there, is owed at that place as a call is, and does not depend on how the instance is judged there (R80). An `onInstantiation` that asks its holder for a choice and tells them nothing (the Lleech's host) does not wait for the sheet: it comes up and is judged as the instance is made, while the table is laid for one created at setup (R67).

**S5 (the order binds, and no place is passed over).** The night is stepped in the order of its sheet, place by place. At each place, every instance with a call there tonight is called (S1). An ability that presents (A6) is called whether or not it functions: its holder is woken and chooses all the same, and nothing comes of it (P3). So at every point of a night there is one next step, the first place still owed. A step that calls anything at a later place while an earlier one is owed is refused; so is a step that calls one of two instances sharing a place without the other; and so is leaving the night while any place is owed (P15, R77). A Poisoner whose place is next chooses before the Empath learns, and the night does not go on until they have.

A call whose words wake its holder only on a condition (the Zombuul, "if no-one died today") is a call only where the condition holds when its place comes. Where it does not hold the ability is not called: nothing is owed, and a step that calls it is refused (R81). What a text lets its holder do at night without requiring it ("once per game, at night") is a permission at that place: it is not owed, and it is lost for the night once a later place has been called.

Only a place where something is called counts, that is a `call` of S2. A `reminder` is no waking (S2), so it is not in the order at all (the Barber's place is where the Storyteller checks the swap was made; it was made when the Barber died, S3, P11). An ability gained is called at the place of the ability, not of the character that gained it (an Alchemist's Poisoner ability at the Poisoner's place, at the same tick as a Poisoner's own, S1); an ability the sheet gives no place that night is not ordered. The phases themselves follow one another and none is skipped: the table is laid, then night, day, dusk, night. (R74, R77, R79, R81. Not settled: where on a later night's sheet a "1st night" ability falls when its first night is a later one, R76.)

## 17. The day

**D0 (the day's clock).** Day d runs: dawn, discussion, nominations open, nominations closed, the execution, dusk. "Today", read at a tick of day d or of the night that follows it, is day d; "tonight" is the night in progress, or the one that follows the day in progress. Every record of this section is stamped with its tick, and so with its day or night. An execution at a tick of the night is of the day just ended for whatever reads "executed today" or "died by execution today" (D4b).

**D1 (nominating).** `Nominate(p, q, t)` may happen while nominations are open iff the life of p registers as alive (G7), no `Nominated(p, ·)` is of today, and no `Nominated(·, q)` is of today. It records `Nominated(p, q, t)` and opens a nomination n. Any seated player may be q, dead or not. An ability that changes who may nominate, or how often, is an effect on these conditions.

**D2 (voting).** While n is open each seated player may vote on it once: `Vote(p, n, t)`, recorded as `Voted(p, n, t)`. A player whose life registers as dead (G7) may vote only if `¬voteSpent(p)`, and the vote sets it (V4). A vote that may not be cast is not a vote that counts for nothing: it is not cast. The step is refused, no `Voted` is recorded, and nothing that reads who voted (the Flowergirl, the Town Crier, a clause that turns on a vote) sees it (R75).

**D3 (the tally).** `Close(n, t)` fixes `tally(n)`: the sum of `weight(p, n)` over every `Voted(p, n)`.

**D3a (a vote's weight is a field).** `weight(p, n)` is 1 unless a `field voteWeight(p, w) [x, expiry]` is in force on p when n closes; then it is w, and with several, their product. Such a field is settled with the rest (A9, A10): if its source does not function, the vote counts once.

**D3b (who may vote, and what passes).** An ability that limits who may vote ("only if they are voting too", "only you and the dead") is a condition on `Vote` for as long as its field is in force. One that changes what a tally needs ("a 50% majority isn't required"), or that sets the outcome of a nomination outright ("force the current execution to pass or fail"), replaces `threshold` or the result of `Close(n)` for that nomination, at the tick it is used.

**D3c (the block).** `threshold(t)` is half the number of players whose life registers as alive at t, rounded up. `onBlock(t)` is the nomination closed today with the greatest tally among those whose tally is at least the threshold when they closed, if exactly one has it; otherwise there is none.

**D4 (execution).** `Execute(q, t)` is an event, recorded as `Executed(q, t)`. *The day's execution* happens at most once a day, at the boundary between the day and dusk (D4a): to the nominee of `onBlock` by the rule of the day, or to the player an ability names by day ("is executed immediately", "might be executed"), in which case nominations close with the event that caused it and the nominee of `onBlock` is not executed. Executions beyond the day's come only from abilities, and after it: D4b and D4c.

**D4a (the execution is the last thing of the day).** The day's execution, `Execute(q, t)` with the kill it carries (D5), happens at one tick, the exact boundary between the day and dusk: after every event of the day, and before dusk and whatever ends or begins at dusk. This holds however it was caused by day. With D4b or D4c, or a public choice that a player owes on learning they have died by it (the Moonchild's, the Klutz's: V5), the boundary is a short run of ticks, the day's execution first, all of it after the day's events and before dusk. Such a choice is of the day (almanac: the Moonchild "chose a player today"), so what lasts until dusk is still in force at it. Dusk follows at once: whatever lasts until dusk is still in force at the execution and ends immediately after it, before any tick of the night that follows. An execution ends the day. An ability that executes "immediately" closes nominations at once and brings the boundary on, so nothing of the day follows the event that caused it; but everything else that event set off (P14) is of the day, and comes strictly before the execution and any death by it. This is a convention, adopted by ruling because it makes these cases unambiguous.

**D4b (a further execution by an ability).** An ability that lets the Storyteller execute its target at any time (a standing "might be executed": the Mutant's, the Cerenovus's) may do so after the day's execution too, if it is functional at the tick before and its condition holds then. The Storyteller chooses when (E6): at the boundary, in a tick of its own after the day's execution and before dusk ("X is executed and dies. Y is executed and dies. Go to sleep."), or at a tick of the night. Either way it is not the day's execution: it is allowed though today's has happened, and tomorrow's is untouched (almanac, Mutant). It is of the day just ended for what reads "executed today" or "died by execution today" (D0). The two placements differ only in what is in force: what lasts until dusk holds at the boundary and has ended by night. Where several died by execution in one day, "which character died by execution" is one of them, the Storyteller choosing (almanac, Undertaker), and "the recently killed executee" is the latest.

**D4c (a second nomination).** An ability that gives a nomination after the day's execution (the Butcher's "after the 1st execution, you may nominate again") opens one more nomination at the boundary, after the `Execute` of the day's execution whether or not it killed. D1's limits of once a day do not bind it: its holder may have nominated already today, and its nominee may have been nominated. It is voted on and closed as any other (D2, D3) and passes if its tally is at least `threshold` when it closes (D3c); it need not exceed any earlier tally. If it passes, `Execute` of its nominee follows in a tick of its own, before dusk, and is not the day's execution. No third nomination follows from it.

**D5 (execution is not death).** `Execute(q, t)` carries `Kill(q, execution)` in the same tick if q was alive at `t−1` ("is executed and dies" is one announcement), which ends in `Die(q, execution)` or does not (section 18). If q is dead, nothing follows. "Is executed" and "executed today" read `Executed`; "dies by execution", "died by execution" and "the killed executee" read `Died(q, execution)`.

**D6 (the record is read as it was).** Where a later occasion asks what kind of player did something ("a Minion nominated today", "a Demon voted today", "which character died by execution"), it is given how that player registered to it at the tick s of the recorded event: `truth(p, aspect, s)`, or, where a permission to misregister (G4) on p was in force at s, the value the Storyteller chose for this reader at s. The reading is made at s, on the reader's behalf, and kept. Nothing between s and the telling changes it: not a change of p's character or side, and not a permission gained or lost. The reader need not have been working at s; it must be working at its place on the sheet (P12). That the event happened is not a reading at all: it is the record (G6). A statement is weighed the same way: a Gossip's statement is true or false as the game stood at the tick it was made. A standing clause is no such look back: the Cannibal's grant is checked at every tick against the game as it stands then (T5).

**D7 (events open occasions).** `Nominate`, `Vote`, `Close`, `Execute`, `Kill`, `Die`, `Learns` and a player's `Choose` open the triggered occasions that name them (P9), judged at the tick before (P10). A `Choose` by p in occasion o with a given answer is recorded as `Chose(p, o, answer, t)`.

**D9 (madness is the player's).** `Mad(p, claim, t)`: the Storyteller judges (E6) that p is trying at t to convince the group of the claim. It is the player's conduct and intent, as it stands at t. It is not something an ability observes or records: no instance need be functional for p to be mad, and nothing is noted at the time for later. An ability that conditions on madness ("if you are mad about being an Outsider, you might be executed") is a standing permission read at every tick (T5): while it is functional and its holder is mad, the Storyteller may execute them (D4, D4b). So a Mutant who was mad while drunk may be executed as soon as they are sober, with no fresh act.

**D8 (exile is apart).** Exiling a Traveller (W3) is no nomination, vote or execution: it leaves none of `Nominated`, `Voted`, `Executed`, and its death is `Died(p, exile)`.

## 18. Killing

**K1 (a death is attempted).** `Kill(p, cause, t)` is the event that abilities and the day produce ("they die", an execution's consequence, an exile). It is resolved in its own tick, in the order K2, K3, K4, and ends in `Die(p, cause)` or in `Survived(p, cause, t)`. A kill of a dead player does nothing and records nothing. Kills of one player in one round (E2) are resolved together, on that round's copy: each is stopped or not on its own (K2, K3), and each one not stopped is a time of dying of its own for K4: a once-only escape answers one of them, the Storyteller choosing which (E6), and the rest stand. If any ends in `Die` the player dies once, with `Died` recorded under each such cause. Arriving together is not arriving as one: it is a matter of how many kills there are, not of their order (by ruling: a Fool under two Witches' curses dies on nominating).

**K2 (protection is a field).** `field protected(p, C) [x, expiry]`, with C a set of causes ("the Demon", execution, anything), is settled with the other fields (A9, A10), so its source must function. While one is in force on p, a `Kill(p, cause)` with cause in C ends in `Survived`. A kill whose text overrides this ("even if for some reason they could not") skips K2, K3 and K4: no protection stops it and no escape replaces it (almanac: the Assassin kills a Fool whose escape is unused). It is also settled at its choice (K7).

**K3 (permission to prevent).** `field mayPrevent(p, C) [x, expiry]` is a field likewise. While it is in force the Storyteller chooses, for each such kill, whether it ends in `Survived` (E6).

**K4 (replacement).** A kill not stopped by K2 or K3 opens the triggered occasions that name it (`on(Kill(p, ·))`: "the 1st time you die, you don't", "another player might die instead", "you die instead"), judged at the tick before (P10). One that is functional may replace the kill: by nothing, by a `Kill` of another player with the same cause, or by another effect its text gives (the Zombuul lives and registers as dead, so the record of the day shows a death to whatever reads it; section 13). A replacing kill is a kill like any other (K1 to K4), except that the occasion that produced it does not open for it again. One replacement answers one kill. Where several could replace one kill, the Storyteller chooses which does (E6), and only that one's occasion runs. A once-only one that was not chosen is not spent: each "the 1st time you die" is counted by the ability that says it, and a kill that another ability answered is not a time its holder died (almanac, Fool; the same holds of the Zombuul and of every such ability). The exception is an answer that leaves the holder registering as dead (the Zombuul's). An ability reads its own holder as any other reader does (G2, G7), so another "the 1st time you die" held by that player reads a death: its occasion runs with nothing left to replace, and it is spent.

**K5 (otherwise they die).** A kill neither stopped nor replaced ends in `Die(p, cause)` in the same tick.

**K6 (a kill that fails is still a use).** The ability that produced the kill has been used whatever the outcome. Occasions that name a death (`onDeath`, "if the Demon kills you", "died today") open on `Die`, and on a player coming to register as dead while alive (the Zombuul's escape, K4): an ability is no oracle about another player either (G2, G7), so a Scarlet Woman becomes a second Zombuul. A `Survived` that leaves the player registering as alive opens none of them. "No one died" reads the absence of `Died`.

**K7 (an overriding kill is settled at its choice).** Where a text has a chosen player die "even if for some reason they could not", the kill is judged once, with the choice that names its target. If x was functional when that choice was judged, `Kill` follows in the next tick whatever the choice set off, a droisoning of x's own holder included. If x was not functional then, no kill is produced. This is the one exception to P13, which judges an effect after its choice.

## 19. Jinxes

A jinx is a rule the game gives about a pair of characters (c₁, c₂), beside their two abilities.

**J1 (a jinx is the Storyteller's).** What a jinx does is done by an instance j that the Storyteller holds (A14). So it is functional whether or not any instance of c₁ or c₂ is: the death or droison of a holder of either changes nothing in it. Where its words turn on one of the two abilities working ("if the Poppy Grower has their ability", "the player the Monk protected"), that is a condition j states and reads, like any other. By ruling (R69): a Leviathan who nominates a poisoned Soldier, and sees them executed, has lost.

**J2 (in force without the Djinn).** A jinx is in force for every jinxed pair of the script, with no Djinn at the table and no rule read out (R70). j is created at the first rest (E2) at which each of c₁ and c₂ is or has been in play, since nothing it says can come up before then, and it is never put away: "if the Spy is (or has been) in play" is true of every tick after.

**J3 (what a jinx changes in an ability).** A jinx may say that an occasion of an ability is otherwise than that ability's text has it: that it does nothing while a condition holds, that under a condition it has another effect, that it is replaced by another, that the ability has an occasion more (one, where several jinxes give the same: the Leviathan's choice each night), or one fewer. The description of that character's ability is then the altered one, in every instance of it and from the start of the game, whether or not the other character is in play (a Summoner may summon a Pukka a night early before any Pukka exists). An altered occasion is still its instance's own: it is judged as that instance's occasions are and needs it to function (P3). So a jinx has two halves. What must hold whatever becomes of the two abilities is j's (J1); what is a change to how one of them acts is that ability's (J3).

**J4 (what is words only).** A jinx that changes only what a player is told, or what may be in play as the table is laid, changes nothing this theory keeps. It is recorded as its words.
