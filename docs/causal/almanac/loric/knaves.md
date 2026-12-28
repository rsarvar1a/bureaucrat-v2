---
id: knaves
name: Knaves
type: loric
ability: "There are 2 Storytellers: one tells the truth and one lies. Each time a player would be told something by a character ability, that player chooses which Storyteller tells them. Once per game, at dusk, the Storytellers may switch which of them lies."
flags: [once, standing]
outside: [fabled, false-info, storyteller, night-order]
---

# Knaves

## Official ability

> There are 2 Storytellers: one lies & one tells the truth. Once per game, at dusk, they might switch.

## Formal ability

> There are 2 Storytellers: one tells the truth and one lies. Each time a player would be told something by a character ability, that player chooses which Storyteller tells them. Once per game, at dusk, the Storytellers may switch which of them lies.

- **"told something by a character ability"**: the almanac: only ability information is affected; rules and other information are always true.
- **"that player chooses which Storyteller"**: the almanac: the player picks each time they communicate.
- **"the Storytellers may switch"**: "might": both Storytellers must agree.

## Instance

- The holders are two Storytellers; the theory has one. Neither is ever droisoned, so x is functional at every tick it is instantiated (A5, A6).
- Flags: `once` (the switch), `standing`.
- `liar`: which of the two Storytellers lies; set before the first night, changed at most once, at a dusk.
- Standing: every `Tell` of ability information is preceded by the hearer's choice of Storyteller; if they choose the liar, the content is false.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| each `Tell` of ability information to p, by night or when p visits by day | `Ask(p, which Storyteller)`; `Choose(p, s)`; then the ability's own `Tell`, given by s. | If s is the liar and the telling instance is functional, the content is false; if s is the other, P4 applies as usual. |
| once, at a dusk, if both Storytellers agree | None. | `liar` changes to the other Storyteller. `spent(x)`. |

## Experiential

Every player whose ability tells them something: before each telling, asked which Storyteller, answers one of the two; then their own ability's experiential, unchanged in form (R12). The players are not told which Storyteller lies, nor whether the switch has happened. The Storytellers are never droisoned, so there is no droisoned presentation of the Knaves itself.

## Almanac

1. With a functional ability, the truth-telling Storyteller gives true information and the lying Storyteller gives false information. [P4 for the truthful one; outside: false-info]
2. The players do not know which is which, and choose a Storyteller each time they are to be told something. [outside: fabled]
3. Both Storytellers tell the truth about the rules and about anything that is not ability information: who is nominated, the Demon's bluffs, the Minion information step. [outside: false-info, night-order]
4. If the player is drunk or poisoned, either Storyteller may tell the truth or lie. [P4: content is free where the instance is not functional; E6]
5. Once per game, at dusk, if both agree, the two exchange roles. [theory 2.3 (`spent`); E6; outside: storyteller]
6. Which Storyteller lies is decided before the first night. [outside: fabled]
7. Example: a Chef chooses the lying Storyteller and is told 3 where there are 2 pairs. [outside: false-info]
8. Example: after the switch a Savant chooses the former liar and is given two true statements. The now-truthful Storyteller's "true information" here overrides the Savant's own one-true-one-false rule. [outside: false-info]

## Outside the theory

- **fabled**: two Storytellers, where the theory has one; a rule over every other ability's tellings.
- **false-info**: tellings false by rule while the telling ability functions; what "true" means for a Savant.
- **storyteller**: whether and when to switch.
- **night-order**: the information steps that are exempt.
