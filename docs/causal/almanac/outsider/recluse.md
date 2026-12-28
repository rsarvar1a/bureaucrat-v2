---
id: recluse
name: Recluse
type: outsider
ability: "Each time an ability reads your alignment or character, the Storyteller chooses whether you register as good or as evil, and as the Recluse or as any 1 Minion or Demon, even if dead."
flags: [worksWhenDead, standing]
outside: [registration, death]
---

# Recluse

## Official ability

> You might register as evil & as a Minion or Demon, even if dead.

## Formal ability

> Each time an ability reads your alignment or character, the Storyteller chooses whether you register as good or as evil, and as the Recluse or as any 1 Minion or Demon, even if dead.

- **"Each time an ability reads"**: "might" is a fresh Storyteller choice at every reading, so it can differ within one night.
- **"the Storyteller chooses"**: who decides.
- **"as the Recluse or as any 1 Minion or Demon"**: a specific character on the script, not only a type.

## Instance

- Flags: `worksWhenDead`, `standing`.
- Standing: `field registersAs(holder(x), ·) [x, none]`: at each reading the Storyteller chooses an alignment in {good, evil} and a character in {Recluse} ∪ Minions ∪ Demons on the script.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing`, at each reading by another ability | None. | The Storyteller chooses what holder(x) registers as for that reading. |

## Experiential

Nothing: never woken, asked or told. A droisoned Recluse is shown the same nothing.

## Almanac

1. Each time the Recluse's alignment is detected, the Storyteller chooses whether they register as good or evil. [E6; outside: registration]
2. Each time an ability that affects specific Minions or Demons targets the Recluse, the Storyteller chooses whether they register as that Minion or Demon. [E6; outside: registration]
3. The choices are independent: good and evil, Outsider, Minion and Demon may all be registered at different points of one night. [E6; outside: registration]
4. Registering as a character gives none of its ability: `character(holder(x))` is unchanged, so no instance of it exists. [A2, printed]
5. A Slayer who chooses a Recluse registering as the Imp kills them. [outside: registration, death]
6. An Empath beside the Recluse may be told 1 one night and 0 the next. [outside: registration]
7. An Investigator may be shown the Recluse as one of two players for a Minion character. [theory 9.1, Investigator; outside: registration]
8. An executed Recluse may be shown to the Undertaker as the Imp: the ability works when its holder is dead. [A4 with `worksWhenDead`; outside: registration]
9. The Storyteller may have the Recluse register as good, so a Chef is told the true number. [outside: registration]

## Outside the theory

- **registration**: the whole ability. Theory 2.1 fixes `registersAs(p,c,t)` as `character(p,t) = c`.
- **death**: the Slayer's kill.

## Jinxes

- Ogre: if the Recluse registers as evil to the Ogre, the Ogre is told they are evil. [outside: jinx]
- Sage: the Recluse might register as the Demon to the Sage. [outside: jinx]
