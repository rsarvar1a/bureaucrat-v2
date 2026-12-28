---
id: godofug
name: God of Ug
type: loric
ability: "The Storyteller chooses a player to wear the Ug hat; they may refuse it. While wearing it, they must speak only one-syllable words, and their vote counts as 2. When they fail, or when the Storyteller chooses, the Storyteller chooses another player to wear it."
flags: [standing, public]
outside: [fabled, public, voting, storyteller]
---

# God of Ug

## Official ability

> One Ug hat. When wear Ug hat, must speak one sound at a time but vote twice. If fail, pass Ug hat.

## Formal ability

> The Storyteller chooses a player to wear the Ug hat; they may refuse it. While wearing it, they must speak only one-syllable words, and their vote counts as 2. When they fail, or when the Storyteller chooses, the Storyteller chooses another player to wear it.

- **"The Storyteller chooses a player"**: the almanac: the Storyteller picks the first wearer and every later one.
- **"they may refuse it"**: the almanac.
- **"one-syllable words"**: "one sound at a time", as the almanac reads it.
- **"or when the Storyteller chooses"**: the almanac lets the hat move for other reasons than failing.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- `field ugHat(p) [x, until passed]`: exactly one at a time. While it is on p: p's vote counts as 2; p must speak in one-syllable words.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | The hat is given in public to a player the Storyteller chooses. | `field ugHat(p)`. |
| the wearer says a word of more than one syllable, or the Storyteller chooses | The hat is passed in public. | The field on p ends; `field ugHat(q)` for a q the Storyteller chooses. |
| a vote by the wearer | None. | The vote counts as 2. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Everything is public: who wears the hat, and when it passes. Nobody is woken, asked or told anything in private.

## Almanac

1. The wearer's vote counts as two votes. [outside: voting]
2. Any one-syllable word is allowed; a hyphenated word does not count as one syllable; one word of more than one syllable loses the hat. [outside: public]
3. The Storyteller chooses the first wearer, and chooses a new wearer if the wearer fails, takes too long to speak, is not having fun, or has worn it too long. [E6; outside: storyteller]
4. Any player may wear it, may refuse it, and may wear it more than once. [outside: public]
5. With no Storyteller present, any player who catches the wearer may say so and the hat is removed. [outside: public]
6. Each day the Storyteller may start with a new wearer or keep the last one. [E6; outside: storyteller]
7. Optional rule: the hat's speech rule applies in the nomination phase only. [outside: voting, storyteller]
8. Example: a nominated wearer defends herself in one-syllable words and keeps the hat. [outside: public]
9. Example: a wearer says "Demon" in a private conversation; the Storyteller gives the hat to another player. The rule holds in private talk too. [outside: public]

## Outside the theory

- **fabled**: a Storyteller-held rule on a player the Storyteller picks.
- **public**: a rule on how a player speaks, in public and in private.
- **voting**: a vote that counts twice.
- **storyteller**: who wears the hat and when it passes.
