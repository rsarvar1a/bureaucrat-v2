---
id: bureaucrat
name: Bureaucrat
type: traveller
ability: "Each night, choose a player other than yourself: until the next dusk, while this ability functions, each vote they cast for an execution counts as 3 votes."
flags: []
outside: [voting, public, travellers]
---

# Bureaucrat

## Official ability

> Each night, choose a player (not yourself): their vote counts as 3 votes tomorrow.

## Formal ability

> Each night, choose a player other than yourself: until the next dusk, while this ability functions, each vote they cast for an execution counts as 3 votes.

- **"until the next dusk"**: "tomorrow" is an expiry at the dusk that ends the coming day.
- **"while this ability functions"**: the tripled vote is a field with this ability as its source, so it lifts at once if the Bureaucrat dies or is exiled.
- **"for an execution"**: a vote on an exile is not affected.

## Instance

- Flags: none.
- On the choice of p: `field voteFactor(p, 3) [x, next dusk]` (a name of our own).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p ≠ holder(x). | `field voteFactor(p, 3) [x, next dusk]`. |

## Experiential

Each night, the first included: woken, asked for a player, answers any player at the table other than themself, alive or dead. Told nothing. A droisoned Bureaucrat is shown the same and no vote changes (P3); the tally is counted aloud, so the missing triple vote can be observed the next day by everyone.

## Almanac

1. Each time the chosen player votes for an execution that day, the vote counts as three, in every nomination they vote on. [outside: voting]
2. If the Bureaucrat dies or is exiled, the chosen player's vote counts once again at once: the field's source is a husk, so the field is not active. [A4, A9; outside: travellers]
3. A vote on an exile is not affected: the chosen player supports an exile once, not three times. [outside: travellers]
4. The tally is counted aloud, so every player can observe who was chosen. [outside: public]
5. A dead player may be chosen; the vote they spend their vote token on counts as three. [outside: voting]

## Outside the theory

- **voting**: vote tallies, vote tokens, and a field that changes what one vote counts.
- **public**: that the tally is counted aloud and reveals the chosen player.
- **travellers**: exile as the way the Bureaucrat dies; exile votes being untouched by abilities.
