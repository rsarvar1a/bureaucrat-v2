---
id: thief
name: Thief
type: traveller
ability: "Each night, choose a player other than yourself: until the next dusk, while this ability functions, each vote they cast for an execution counts negatively."
flags: []
outside: [voting, public, travellers]
---

# Thief

## Official ability

> Each night, choose a player (not yourself): their vote counts negatively tomorrow.

## Formal ability

> Each night, choose a player other than yourself: until the next dusk, while this ability functions, each vote they cast for an execution counts negatively.

- **"until the next dusk"**: "tomorrow" is an expiry at the dusk that ends the coming day.
- **"while this ability functions"**: the changed vote is a field with this ability as its source, so it lifts at once if the Thief dies or is exiled.
- **"for an execution"**: a vote on an exile is not affected.
- **"counts negatively"**: the count of the vote is multiplied by −1, so it composes with a Bureaucrat's tripling to −3.

## Instance

- Flags: none.
- On the choice of p: `field voteFactor(p, −1) [x, next dusk]` (a name of our own).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p ≠ holder(x). | `field voteFactor(p, −1) [x, next dusk]`. |

## Experiential

Each night, the first included: woken, asked for a player, answers any player at the table other than themself, alive or dead. Told nothing. A droisoned Thief is shown the same and no vote changes (P3); the tally is counted aloud, so the missing negative vote can be observed the next day by everyone.

## Almanac

1. Each time the chosen player votes for an execution that day, the tally goes down by one instead of up by one. [outside: voting]
2. If the Thief dies or is exiled, the chosen player's vote counts positively again at once: the field's source is a husk, so the field is not active. [A4, A9; outside: travellers]
3. A vote on an exile is not affected: the chosen player supports an exile as +1. [outside: travellers]
4. The tally is counted aloud, so every player can observe who was chosen. [outside: public]
5. With ten alive, a tally of four that would have been six without the field does not reach the threshold, and the nominee is not executed. [outside: voting]
6. If a Bureaucrat chose the same player, each of their votes counts as −3: the two fields multiply. [outside: voting]

## Outside the theory

- **voting**: vote tallies, the threshold, and a field that changes what one vote counts.
- **public**: that the tally is counted aloud and reveals the chosen player.
- **travellers**: exile as the way the Thief dies; exile votes being untouched by abilities.
