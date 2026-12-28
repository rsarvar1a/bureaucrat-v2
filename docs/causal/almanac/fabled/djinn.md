---
id: djinn
name: Djinn
type: fabled
ability: "Each pair of jinxed characters on the script has a special rule, which applies whether or not this ability is at the table. At the start of the game, all players are told every such rule, whether or not those characters are in play."
flags: [standing, public]
outside: [jinx, fabled, public]
---

# Djinn

## Official ability

> Use the Djinn's special rule. All players know what it is.

## Formal ability

> Each pair of jinxed characters on the script has a special rule, which applies whether or not this ability is at the table. At the start of the game, all players are told every such rule, whether or not those characters are in play.

- **"whether or not this ability is at the table"**: by ruling (R70): a jinx needs no Djinn. The Djinn is how the players come to be told.

- **"Each pair of jinxed characters on the script"**: the almanac: one rule per jinxed pair, several at once where there are several pairs.
- **"whether or not those characters are in play"**: the almanac: the rules are read out even with no jinxed character in play.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- For each jinxed pair on the script: one rule, which is an instance of its own that the Storyteller holds (theory J1, R69), not something x sources, so it is in force without x (J2, R70). What a rule changes in one of its two abilities is laid over that ability (J3). Each is written, where it can be, in the Jinxes section of the two characters' entries.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | `Tell(all, every special rule for this script)`. | None. |
| `standing` | None. | Each special rule is in force. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. All players are told every special rule in public at the start of the game; the domain is fixed by the script. Nothing is told in private by the Djinn itself; a special rule may change what one of its two characters is asked or told, and that belongs to that character's experiential on this script (R12).

## Almanac

1. The Djinn is in play in every game whose script has a jinxed pair, and its rules are those the official list gives for the pairs on the script. [outside: jinx, fabled]
2. Each rule is specific to one pair of characters; with several jinxed pairs there are several rules, all in force. [outside: jinx]
3. All players are told every rule at the start of the game, even if no jinxed character is in play. [outside: public]
4. A rule lets its two characters be on the same script, and in play together where the rule allows. [outside: jinx]
5. Example (Pit-Hag and Heretic, "a Pit-Hag cannot create a Heretic"): a Pit-Hag who chooses the Heretic is refused and chooses again, so on this script the Heretic is not in the domain of the Pit-Hag's ask. [R12; outside: jinx]
6. Example (Spy and Magician): the rule is read out with neither in play, so the reading says nothing about which characters are in play. [outside: public]
7. The official list of special rules is the table of jinxes; each rule is restated under Jinxes in the entries of its two characters and is not repeated here. [outside: jinx]

## Outside the theory

- **jinx**: every special rule: a rule between two characters that neither ability text gives.
- **fabled**: a Storyteller-held ability whose content depends on the script.
- **public**: the reading out of the rules.
