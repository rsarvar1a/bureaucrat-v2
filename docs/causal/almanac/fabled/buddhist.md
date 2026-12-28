---
id: buddhist
name: Buddhist
type: fabled
ability: "The Storyteller publicly names one or more veteran players. For the first 2 minutes of each day, those players may not talk, in public or in private."
flags: [standing, public]
outside: [fabled, public, storyteller]
---

# Buddhist

## Official ability

> For the first 2 minutes of each day, veteran players may not talk.

## Formal ability

> The Storyteller publicly names one or more veteran players. For the first 2 minutes of each day, those players may not talk, in public or in private.

- **"publicly names"**: the almanac has the Storyteller declare who is affected; "veteran" is not a property the game can read.
- **"in public or in private"**: the almanac: no whispering and no talking to each other.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- For each named p: `field silent(p) [x, 2 minutes after each dawn]`, renewed each day.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | `Tell(all, "the Buddhist is in play; these players are affected")`. | Marks each named p. |
| `day`, first 2 minutes | The Storyteller tells the named players when the time is up. | Each named p may not talk. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. No player is woken, asked or told anything in private. The named players are told in public that they are affected and, each day, when the 2 minutes have passed.

## Almanac

1. For the first 2 minutes of each day a named player may not talk at all: not in public, not in a private conversation, not to another named player. [outside: public]
2. The named players are declared at the start of the game, each with their consent. [outside: fabled]
3. Being named does not change the player's character: `character(p)` is unchanged and no instance is created for p. [theory 2.1; E5 does not apply]
4. The Storyteller may remove the Buddhist at any time, saying so in public; x is then gone and the rule ends. [A2, A3; outside: fabled]
5. With no timer the Storyteller judges the 2 minutes and tells the named players when they end. [outside: storyteller]
6. Example: two named players do not talk for the first 2 minutes of each day and talk freely after. [outside: public]
7. Example: a named Minion is bound the same way; the rule does not read character or alignment. [outside: public]

## Outside the theory

- **fabled**: a Storyteller-held ability naming players by consent; removal by declaration.
- **public**: a rule on who may speak, and real time within a day.
- **storyteller**: judging the 2 minutes.
