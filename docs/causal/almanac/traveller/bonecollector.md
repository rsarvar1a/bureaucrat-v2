---
id: bonecollector
name: Bone Collector
type: traveller
ability: "Once per game, at night except the first, choose a dead player: they gain their own character's ability afresh, bound to this one and working while they are dead, until dusk."
flags: [once]
outside: [night-order, voting, public, other]
---

# Bone Collector

## Official ability

> Once per game, at night*, choose a dead player: they regain their ability until dusk.

## Formal ability

> Once per game, at night except the first, choose a dead player: they gain their own character's ability afresh, bound to this one and working while they are dead, until dusk.

- **"at night except the first"**: the asterisk, written out.
- **"gain … afresh"**: "regain" is a new instance of the ability: unspent, and anything it does at its start happens again.
- **"bound to this one"**: the almanac ends the regained ability if the Bone Collector dies, which is what a bound instance does and a semi-bound one does not.
- **"working while they are dead"**: the player stays dead; the new instance is not a husk.
- **"until dusk"**: the instance itself ends at the next dusk.

## Instance

- Flags: `once`.
- On the choice of p: `new y [ability of character(p), p, x, bound, worksWhenDead]`, ending at the next dusk (`Replaced(y)` at dusk; the theory gives instances no expiry).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a dead player p. | `new y [ability of character(p), p, x, bound, worksWhenDead]` until dusk. Nothing is told to p. |

## Experiential

Each night except the first, until spent: woken, asked, answers no or one dead player at the table. Told nothing. After choosing: not woken again. A droisoned Bone Collector's choice is spent (L11) and the chosen player gets a phantom (P3), which shows them their ability's own experiential (L5a) while the Bone Collector stays not functional, and no later than dusk.

## Almanac

1. The chosen player must be dead and stays dead, and has their ability: the new instance works when dead. [A4, A6]
2. A "you start knowing" or once-per-game ability may be used again even if it was used before: the new instance has not met its start and is unspent. [P1, theory 2.3]
3. The chosen player is not told they were chosen; they find out when woken to use the ability. [no event is addressed to them; theory 8]
4. If the Bone Collector dies, the player no longer has the regained ability: the regained ability is given by another's ability, so it is bound (R3), and a bound instance is gone when its source is a husk. R4 is for what an ability's own holder gains. [A2, L7, R3]
5. Having chosen a player, the Bone Collector has no further use. [P1, L11]
6. Answering no on a night does not use the ability. [definition of the choice]
7. At the next dusk the chosen player loses the ability; on the following night they have none. [outside: other]
8. The chosen player may be woken that same night to use the ability (a Flowergirl is told about that day's votes; a Witch curses). [outside: night-order]
9. A dead Traveller may be chosen: a dead Butcher is prompted to nominate again after the next day's execution. [outside: voting]
10. A regained Juggler ability counts guesses the dead Juggler made earlier that day, before regaining it. [outside: public]

## Outside the theory

- **night-order**: when the regained ability is called on the night it is regained.
- **voting**: a dead player nominating through a regained ability.
- **public**: what a regained ability reads of things said earlier in public.
- **other**: an instance with an expiry (dusk); a "regain" that behaves as bound where R4 reads "gain" as semi-bound.
