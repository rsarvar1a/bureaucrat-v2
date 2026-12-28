---
id: courtier
name: Courtier
type: townsfolk
ability: "Once per game, at night, choose a character: 1 player of that character, if there is one, is drunk for 3 nights and 3 days starting now, while this ability functions."
flags: [once]
outside: [win, storyteller, jinx]
---

# Courtier

## Official ability

> Once per game, at night, choose a character: they are drunk for 3 nights & 3 days.

## Formal ability

> Once per game, at night, choose a character: 1 player of that character, if there is one, is drunk for 3 nights and 3 days starting now, while this ability functions.

- **"1 player of that character, if there is one"**: the choice is of a character, which may be not in play; with several copies in play only one is made drunk.
- **"starting now"**: tonight is the first of the three nights; the drunkenness ends at the third dusk after the choice.
- **"while this ability functions"**: the drunkenness has this ability as its source, so it lifts while the Courtier is droisoned or dead and returns if the Courtier recovers in time.

## Instance

- Flags: `once`.
- On the choice of c: for one player q with `registersAs(q, c)`, if any: `field droison(q) [x, third dusk from now]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a character c. | For one q with `registersAs(q, c)`: `field droison(q) [x, third dusk from now]`. |

## Experiential

Each night until spent: woken, asked, answers no or any character on the script. Told nothing, so not told whether the character is in play. After choosing: not woken again. A droisoned Courtier chooses in the same way; nobody is made drunk, and the choice is spent (P3, L11).

## Almanac

1. The drunkenness starts at the choice and lasts three nights and three days: it expires at the third dusk after. [A7]
2. The Courtier is not told whether the character is in play; a character not in play may be chosen, and then nobody is drunk. [L5, P3]
3. The choice is of a character, not a player. [experiential]
4. If a droisoned Courtier chooses, nobody is drunk, then or after the Courtier is sober again. [P3; theory open question 8]
5. If the Courtier becomes droisoned after choosing, the chosen player is sober; if the Courtier is sober again before the three nights and three days end, the player is drunk again. [A9, A10]
6. When the drunkenness expires the Courtier has no ability left. [A7, L11]
7. After choosing, the Courtier is not woken again, whether or not the choice had an effect. [L11]
8. With several players of the chosen character, only one is made drunk. [E6; theory 9.1]
9. The drunk player's ability does not function, and they are called as usual: a drunk Shabaloth chooses and nobody dies. [A5, A6, P1, P3]
10. A drunk Mastermind's ability does not function: the game ends when the Demon is executed. [A5, A6; outside: win]

## Outside the theory

- **win**: the Mastermind example.
- **storyteller**: which player is drunk when several are the chosen character; the almanac does not say who decides.
- **jinx**: Summoner, Vizier.

## Jinxes

- Summoner: if the living Summoner has no ability, the Storyteller has the Summoner ability. [outside: jinx]
- Vizier: if the Vizier loses their ability, they learn this, and cannot die during the day. [outside: jinx]
