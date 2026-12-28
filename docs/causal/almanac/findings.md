# What the almanac told us about the theory

Written after the 181 entries were drafted against draft 4 of [theory.md](../theory.md). Each entry marks a ruling of the official almanac that the theory contradicts as `[conflict: label]` (48 of them, in 37 entries) and each thing it needed that the theory lacks under *Outside the theory*. This file groups them. Draft 5 answers a few; the rest are open. The notes were triaged on 2026-12-27: 26 are resolved and cite what resolves them, and the 29 left are grouped in [the roadmap](../roadmap.md), item 4.

The entries were drafted by parallel agents from the official text and checked only for form (front matter, length, tags, a basis on every statement). Their content has not had a second read.

## Conflicts, by what they say about the theory

### 1. An occasion is not always judged once (P2)

P2 judges a whole occasion at the tick before it opens. The almanac judges later, or piece by piece:

- **Goon**: the chooser becomes drunk on choosing, and that same use fails. Choices earlier in the same waking stand.
- **Po**: of three kills in one waking, those after the Goon fail.
- **Chambermaid**: made drunk by her own choice of the Goon, she is told a false number that night.
- **Pukka**: a death already due is cancelled by poisoning that comes later.
- **Moonchild**: what matters is sobriety at night, when the kill lands, not at the choice.
- **Acrobat**, **Yaggababble**, **Gossip**, **Princess**: fit only if the choice and its consequence are two occasions.

This is the largest finding. The likely repair: an occasion is a sequence of steps, each judged when it is taken, and a deferred effect is an occasion of its own judged when it lands.

### 2. Presentation is not always a must (R9, P1, L5)

- **Preacher**: a preached Minion is not woken, and wakes again if the Preacher is poisoned. Neither droison (which presents) nor gone (which is permanent).
- **Boffin**: while the Boffin is droisoned the Demon "has no ability, so does not wake".
- **Wraith**: a droisoned Wraith is told they may not open their eyes.
- **Cult Leader**: woken only if their alignment changed.
- **Professor**: a drunk Professor's choice of a secretly living player is refused, so the domain reads hidden state.
- **Cannibal**: the Storyteller *may* pretend an ability after an evil execution.
- **Fiddler**, **Deus ex Fiasco**, **Toymaker**: abilities that present and are not called.
- **Nightwatchman**, **Engineer**, **Huntsman**: the other player is not woken when the holder is drunk, so a telling to someone else is an effect, not protocol.

R9 as a universal "must" does not survive. Either "has no ability" is a fourth state (suppressed: exists, does not present, can return), or R9 holds only for the holder's own occasions and the almanac's exceptions are listed.

### 3. Grants, death and binding (R3, R4, A2)

- **Cannibal**, **Hermit**: a granted ability that itself works when dead survives the granter's death; the rest are lost. A2 makes every bound child of a husk gone.
- **Bone Collector**: the regained ability is lost when the Bone Collector dies: bound, not semi-bound, though the word is "regains".
- **Plague Doctor**: the Storyteller's gained ability lasts the game: unbound.
- **Sweetheart**: "works while dead", against the role table's sourceless field. They differ only if the dead Sweetheart is droisoned.
- **Apprentice**: "until they die", with no exception for abilities that work when dead.

Binding cannot be read off "has" and "gain" alone (the wording test). It is per character, and the husk rule for bound children needs the child's own `worksWhenDead`.

### 4. Believing characters (A2's phantom clause)

**Drunk**, **Lunatic**, **Marionette**: a phantom under a functioning source, for the whole game. Draft 5 answers this: `lapsing` marks only the phantoms of empty gains, and section 14 gives believing characters their own rule.

### 5. Droison is of a player (A5, A8)

- **Boffin** with a self-droisoning gift (Sailor): only the Demon's granted ability is droisoned, not the Demon.
- **Barista**, **Beggar**: droison that is removed or cannot land while a field is in force.
- **Monk**, **Soldier**: "safe from the Demon" includes the Demon's poisoning. A field that blocks a field.

Droison may need a target finer than a player (an instance), and fields need a way to exclude other fields.

### 6. Once is not always per instance (L11, E5)

- **Barista**: a spent once-per-game ability may be used again.
- **Fang Gu**: the once belongs to the game; a new Fang Gu does not get another.
- **Doomsayer**, **Damsel**: once per player, or one guess shared by all Minions.
- **Fool**, **Mezepheles**: a once-only effect with no choice in it.

### 7. When "start knowing" happens (E2)

Twelve Townsfolk (Steward, Knight, Chef, Noble, Investigator, Washerwoman, Librarian, Clockmaker, Grandmother, Shugenja, Pixie, Bounty Hunter): the almanac gives the telling when the character is called in the night, after the Poisoner. E2 runs `onInstantiation` in the tick of creation. Proposition 13 already assumes the almanac's order; E2 should say that the occasion comes up at the character's call.

### 8. The Storyteller is not a player (theory 1)

**Mayor** ("Fabled don't count as players"), **Plague Doctor** (cannot be targeted). The Storyteller as holder is useful; as a player it is wrong.

### 9. False by rule (P4)

**Vortox** (a functional Townsfolk is told something false, and a droisoned one must be too), **Fibbin**, **Atheist**, **Deus ex Fiasco**, the **Magician**'s Minion and Demon information, the **Puzzlemaster**'s wrong guess. P4's truth condition needs to be overridable by a field.

### 10. Mistakes in the role table (theory 9.1)

- **Courtier**: with several copies of the chosen character, only one is drunk.
- **Pit-Hag**: any character may be chosen; one in play does nothing.
- **Boffin**: a new Demon has a gift too, possibly a different one, so the holder is "the Demon" read now, and the grant is not once.
- **Philosopher**: a player who becomes the chosen character later is drunk (draft 5's T5 gives this).

### 11. No holder, or many

**Lil' Monsta** (held by no player, asked of the Minions jointly), **Legion** (one kill shared by many instances), **Hindu** (a death, a change and a revival at once).

## What is outside, by how often

| Tag | Entries |
|---|---|
| storyteller | 103 |
| death | 78 |
| night-order | 77 |
| other | 77 |
| public | 70 |
| alignment | 66 |
| voting | 54 |
| win | 44 |
| jinx | 40 |
| travellers | 39 |
| protection | 34 |
| setup | 30 |
| registration | 29 |
| fabled | 27 |
| seating | 15 |
| false-info | 10 |
| madness | 10 |

Draft 5 brings seating, alignment, registration and Travellers inside; the entries still carry those tags, having been written before it. The three largest remaining gaps are death and protection, the night order, and what is done and seen in public. "Other" is large enough that the tag list wants more rows; reading those 77 is the next piece of work.

## Things the theory cannot express that recur

- **A telling or asking addressed to someone other than the holder** (King, Preacher, Snake Charmer, Harlot, Gangster, Al-Hadikhia, Fearmonger, Barber, Hatter).
- **A domain that is free text** (Savant, Artist, Fisherman, Amnesiac, Wizard, Zenomancer, Yaggababble), so R12 has nothing to hold a false telling to.
- **Truth that is the Storyteller's belief** (High Priestess, General, Fisherman).
- **A flag on one clause of an ability** ("even if dead" on the Spy's registration, the Puzzlemaster's drunkenness; Vigormortis granting it).
- **Abilities used in public** (Slayer, Judge, Butcher, Gunslinger, Psychopath, Goblin, Vizier, Riot, Leviathan): a droisoned holder cannot be shown a working experience, because the whole town sees the result.
- **An instance with an expiry** (Bone Collector), and one that meets another's occasion (Exorcist).
