---
id: professor
name: Professor
type: townsfolk
ability: "Once per game, at night except the first, choose a dead player: if they are a Townsfolk, they are resurrected, and have their ability afresh."
flags: [once]
outside: [night-order, public, other]
---

# Professor

## Official ability

> Once per game, at night*, choose a dead player: if they are a Townsfolk, they are resurrected.

## Formal ability

> Once per game, at night except the first, choose a dead player: if they are a Townsfolk, they are resurrected, and have their ability afresh.

- **"at night except the first"**: the asterisk, written out.
- **"have their ability afresh"**: resurrection creates a new instance, so a once-per-game ability already used can be used again and a start-knowing ability tells again.

## Instance

- Flags: `once`.
- On the choice of p: if p registers as a Townsfolk, `Revive(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a dead player p. | If p registers as a Townsfolk: `Revive(p)`. |

## Experiential

Each night except the first, until spent: woken, asked, answers no or a dead player (a choice of a player who is alive is refused and asked again). Told nothing; the resurrection is announced to all at dawn. After choosing: not woken again. A droisoned Professor chooses in the same way, under the same limit; nobody is resurrected, and the choice is spent (P3, L11).

## Almanac

1. If the chosen dead player is a Townsfolk, they are alive again. [E4]
2. If the chosen player is an Outsider, Minion or Demon, nothing happens and the choice is spent. [P1, L11]
3. The resurrected player has their ability again, including a once-per-game ability already used: the new instance is unspent. [E4, theory 2.3]
4. Whether the resurrected player acts that night depends on whether they would be called before or after the Professor. [outside: night-order]
5. A resurrected player with a first-night-only or start-knowing ability uses it at once, when the Professor's occasion ends. [E4, E2, P1; outside: night-order]
6. The test reads the player's character, not the character they claim: a dead Lunatic is not resurrected. [theory 2.1]
7. At dawn the Storyteller declares which player is alive again, not why, and not their character. [outside: public]
8. A player who is alive cannot be chosen, even one whose return to life is not yet public: the Storyteller refuses and asks again. The domain of the ask therefore reads hidden state. [conflict: L5]
9. A droisoned Professor's choice resurrects nobody and is spent. [P3, L11]
10. After choosing, the Professor is not woken again. [L11]

## Outside the theory

- **night-order**: whether the resurrected player is called tonight; first-night-only abilities used on a later night.
- **public**: the dawn announcement of a resurrection.
- **other**: an ask whose domain is "dead players" as the Grimoire has them, not as the town knows them: the theory's domains are built from public things only.
