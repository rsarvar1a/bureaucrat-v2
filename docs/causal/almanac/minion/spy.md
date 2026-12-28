---
id: spy
name: Spy
type: minion
ability: "Each night, you are shown the Grimoire. Each time another ability reads your alignment or character, the Storyteller chooses whether you register as good and as a Townsfolk or Outsider of their choice, even if dead."
flags: [standing, worksWhenDead]
outside: [registration, storyteller, alignment, other, jinx]
---

# Spy

## Official ability

> Each night, you see the Grimoire. You might register as good & as a Townsfolk or Outsider, even if dead.

## Formal ability

> Each night, you are shown the Grimoire. Each time another ability reads your alignment or character, the Storyteller chooses whether you register as good and as a Townsfolk or Outsider of their choice, even if dead.

- **"you are shown the Grimoire"**: a telling, whose content is the whole Grimoire.
- **"Each time another ability reads … the Storyteller chooses"**: "might register" is a choice by the Storyteller, made afresh for each reading. It may differ within one night.
- **"even if dead"**: kept where the official text has it, on the registration only. The official text does not give it to seeing the Grimoire.

## Instance

- Flags: `standing`, `worksWhenDead`. The flag belongs to the second sentence only; the theory has one flag for the whole instance.
- Standing, per reading by an ability of another player: the Storyteller chooses `registersAs(holder(x), good)` or not, and `registersAs(holder(x), c)` for a Townsfolk or Outsider c, or not.
- Creates no instance.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Tell` the Grimoire. | None. Truth (P4): the Grimoire as it stands. |
| `standing`, even if dead | None. | For each reading, the Storyteller chooses what the Spy registers as: good or evil; the Spy, or a Townsfolk or Outsider. |

## Experiential

Each night: woken, shown the Grimoire for as long as they need. The domain is any Grimoire: a character on the script, an alignment and any reminder tokens for each player at the table. Asked nothing.

By P4 a droisoned Spy is still shown a Grimoire and it need not be the true one. The almanac does not say so.

## Almanac

1. To an ability that detects or affects good players the Spy may register as good; to one that detects Townsfolk or Outsiders, as a particular Townsfolk or Outsider. Which is the Storyteller's choice. [outside: registration, storyteller]
2. The choice is made per reading: the Spy may register as several characters, or as both alignments, in one night. [outside: registration]
3. Registering as a character does not give the Spy that character's ability: no instance is created and `character(holder(x))` is unchanged. [A2]
4. Each night the Spy is shown the Grimoire for as long as they need. [P1]
5. An ability that only affects good players, Townsfolk or Outsiders may be let work on a Spy who registers so (the Virgin's execution). [outside: registration]
6. A dead Spy still registers as the Storyteller chooses (the Undertaker is shown the Drunk). [`worksWhenDead`, A4; outside: registration]

## Outside the theory

- **registration**: registering as an alignment or character the token does not have; the theory fixes `registersAs` to the token (2.1).
- **storyteller**: the choice at each reading.
- **alignment**: good and evil.
- **other**: "even if dead" on one clause of an ability and not the other; a telling whose content is the entire hidden state, so that its domain is every possible Grimoire.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: An Alchemist-Spy has no Spy ability & a Spy is in play. After each execution, a living Alchemist-Spy may publicly guess a living player as the Spy. If correct, the Demon must choose the Spy tonight. [outside: jinx]
- Damsel: If the Spy is (or has been) in play, the Damsel is poisoned. [outside: jinx]
- Heretic: Only 1 jinxed character can be in play. [outside: jinx]
- Magician: When the Spy sees the Grimoire, the Demon and Magician's character tokens are removed. [outside: jinx]
- Ogre: The Spy registers as evil to the Ogre. [outside: jinx]
- Plague Doctor: If the Storyteller would gain the Spy ability, a Minion gains it, and learns this. [outside: jinx]
- Poppy Grower: If the Poppy Grower has their ability, the Spy does not see the Grimoire. [outside: jinx]
