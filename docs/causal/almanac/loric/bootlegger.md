---
id: bootlegger
name: Bootlegger
type: loric
ability: "This script has homebrew characters or homebrew rules. The Storyteller publicly states each homebrew rule, and it applies while this ability functions."
flags: [setup, standing, public]
outside: [fabled, other, public, voting, death, registration]
---

# Bootlegger

## Official ability

> This script has homebrew characters or rules.

## Formal ability

> This script has homebrew characters or homebrew rules. The Storyteller publicly states each homebrew rule, and it applies while this ability functions.

- **"The Storyteller publicly states each homebrew rule"**: the almanac: a homebrew rule is declared with the Bootlegger.
- **"while this ability functions"**: a declared rule is a standing state sourced by this ability.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `setup`, `standing`, `public`.
- For each homebrew rule: one standing rule sourced by x, of whatever form the Storyteller declares. A homebrew character is a character like any other: its instances are printed instances of their holders, not of the Bootlegger.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | `Tell(all, each homebrew rule)`. Homebrew characters are printed on the character sheet. | None. |
| `standing` | None. | Each homebrew rule is in force. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. All players are told each homebrew rule in public, and see each homebrew character on the script. What a homebrew character shows its holder is that character's own experiential, which its author must supply (R12).

## Almanac

1. A homebrew character is any unofficial character; it can be anything, and is used as a normal character once on the script. [outside: other]
2. A homebrew rule is any unofficial rule; it can be anything, and is declared to all players with the Bootlegger. [outside: public, other]
3. Example: a homebrew Townsfolk is on the script and played as a Townsfolk. [outside: other]
4. Example: a homebrew Demon, "Each night*, choose 2 alive players: they die, but register as alive during the day." [outside: other, death, registration]
5. Example: a homebrew rule gives dead players a second vote token on a stated condition; two players who do not meet it do not get one. [outside: voting, other]

## Outside the theory

- **fabled**: a Storyteller-held ability whose content the Storyteller writes.
- **other**: homebrew characters and rules: no fixed content to formalise.
- **public**: declaring a rule.
- **voting**: the example rule.
- **death**: the example Demon.
- **registration**: the example Demon: registering as alive.
