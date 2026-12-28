---
id: philosopher
name: Philosopher
type: townsfolk
ability: "Once per game, at night, choose a good character: you gain its ability, semi-bound to this one. While this ability functions, each player of that character is drunk."
flags: [once]
outside: [night-order]
---

# Philosopher

## Official ability

> Once per game, at night, choose a good character: gain that ability. If this character is in play, they are drunk.

## Formal ability

> Once per game, at night, choose a good character: you gain its ability, semi-bound to this one. While this ability functions, each player of that character is drunk.

- **"semi-bound to this one"**: the gained ability lasts while the Philosopher ability exists, and does not need it to be functioning (R4).
- **"While this ability functions … is drunk"**: the drunkenness is a standing state sourced by the Philosopher ability, not by the gained copy (R5), so it lifts while the Philosopher is droisoned or dead and returns after.
- **"each player of that character"**: read at every tick, so a player who becomes that character later is drunk too. (Theory 9.1, T5.)

## Instance

- Flags: `once`.
- On the choice of g: `new y [g, holder(x), x, semi]`.
- Standing, for every q with `registersAs(q, g)`: `field droison(q) [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a good character g on the script. | `new y [g, holder(x), x, semi]`. From then on, `field droison(q) [x, none]` for each q who registers as g. |

## Experiential

Each night until spent: woken, asked, answers no or one Townsfolk or Outsider on the script. After choosing g: the experiential of g, for as long as an instance or phantom of g presents.

## Almanac

1. The choice can be made once. Making it while not functional uses it and gains nothing. [L11, P3, R11]
2. The Philosopher gains the ability and does not become the character: `character(holder(x))` is unchanged. [E5 does not apply]
3. A player of the chosen character is drunk while the Philosopher ability functions; if the Philosopher dies or is droisoned, that player is sober; when the Philosopher is sober again, that player is drunk again. [A9, A10; Propositions 2 and 9]
4. A player who becomes the chosen character after the choice is drunk. [T5, A7: a standing field; theory 9.1]
5. The gained ability is called when its character would be called. A first-night-only ability gained later is used on the night it is gained. [outside: night-order]
6. A gained ability that works when dead works while the Philosopher is dead. [A4, L2; Proposition 9]
7. A Philosopher whose ability is restored may choose again, the same character or another: a new instance is unspent. [E4, theory 2.3]

## Outside the theory

- **night-order**: when a gained ability is called, and the "use it tonight" rule for first-night abilities.

## Jinxes

- Bounty Hunter: if the Philosopher gains the Bounty Hunter ability, a Townsfolk might turn evil. [outside: jinx]
