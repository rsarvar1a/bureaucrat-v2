# The belief layer

[Theory](theory.md) · [Inspirations](inspirations.md)

Draft 1: a frame, not yet a theory. The base theory says what is true and what each player is asked, told and shown. It has no predicate for what anyone believes. This layer sits on top of it.

## 1. What it is

**B0 (a function, not an ability).** The belief layer is a function of the base state and the whole record of protocol events, read with full information. It is not an instance: it has no holder, cannot be droisoned, and is not the Storyteller-as-player.

**B1 (one way).** The layer reads the base theory and writes nothing into it. No base state depends on anything here (P4).

## 2. Its own state

The layer keeps a state of its own, over the base game state:

| State | Meaning |
|---|---|
| `filling(slot)` | The content given to a free slot of the base theory: what a not-functional ability's `Tell` actually said. |
| `heard(p,t)` | p's view (theory 8) with every free slot filled: the sequence of what p was asked, told and shown, with contents. |
| `worlds(p,t)` | The base runs p cannot rule out at t. |
| `believes(p, φ, t)` | φ holds in every run of `worlds(p,t)`. `possible(p, φ, t)`: in some. |

`worlds` is the layer's state machine: it starts as every legal run of the script and seating p knows, and each event p observes removes the runs it is inconsistent with.

## 3. Rules

**B2 (fillings).** Every free slot is filled with a member of its domain (theory P4, R12). The filling is a Storyteller choice, and an event of this layer.

**B3 (update).** `worlds(p,t)` is the set of legal base runs r, with fillings, such that `heard(p)` in r up to t equals `heard(p,t)`.

**B4 (no news, no telling).** A `Tell` to p may be omitted if `worlds(p)` would be the same with and without it. A Drunk shown the Dreamer who becomes the Dreamer need not be told; nor a Lunatic shown the Fang Gu who is jumped to; nor a Boffin whose real grant is the ability they were told of while droisoned.

**B5 (silence is information).** Where the base theory has a telling that is made only on a change (N3), its absence is an observation: B3 removes the runs in which the change happened.

## 4. Questions for this layer

1. **Must a filling be believable?** B2 holds a filling to its domain only. An Empath told 2 beside a neighbour they know to be good has been told something no run in `worlds` allows. Is the Storyteller held to a filling that leaves `worlds(p)` non-empty?
2. **What a player knows of the rules.** `worlds` ranges over legal runs. A ruling a player was not warned of (a Marionette shown a Demon by way of the Lunatic) is legal and outside what they would consider; the practice of saying so beforehand is a statement about the starting `worlds`.
3. **Asked and answered.** A player may ask the Storyteller whether a change would have been told (N3). Is the answer an event of this layer?
4. **Public events.** `heard` is built from what is addressed to p. What the whole town sees (deaths, nominations, votes, a declared ability) is not yet in any view.
5. **Other players' words.** Claims made in conversation are not events of either layer.
