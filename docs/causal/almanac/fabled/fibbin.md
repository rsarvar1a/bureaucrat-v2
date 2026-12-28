---
id: fibbin
name: Fibbin
type: fabled
ability: "Once per game, when a good player would be told something by an ability, the Storyteller may choose that they are told something incorrect instead. That ability still functions, and this one is then spent."
flags: [once]
outside: [false-info, fabled, storyteller, alignment]
---

# Fibbin

## Official ability

> Once per game, 1 good player might get incorrect information.

## Formal ability

> Once per game, when a good player would be told something by an ability, the Storyteller may choose that they are told something incorrect instead. That ability still functions, and this one is then spent.

- **"when a good player would be told something by an ability"**: the almanac: it touches only information the Storyteller gives a player because of an ability.
- **"the Storyteller may choose"**: "might": the choice is the Storyteller's, and it need never be made.
- **"That ability still functions"**: the almanac: it does not make an ability fail as drunkenness or poisoning does.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `once`.
- Creates no instance and no field. On its use it replaces the content of one `Tell` of another instance y, held by a good player, with a member of the same domain that is not the content y's ability prescribes.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| once, at a `Tell` of an ability to a good player, if the Storyteller chooses | None of its own: the other ability's protocol runs in its own form. | The content told is incorrect. `spent(x)`. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. The Fibbin wakes, asks and tells nobody. The player it touches is shown exactly their own ability's experiential, with a content from the same domain (R12); nothing marks the telling as the Fibbin's.

## Almanac

1. The Fibbin does not make an ability fail: no droison field is created, the touched instance stays functional, and its effects happen. [A8, P3; outside: false-info]
2. Only what an ability tells its holder can be made incorrect: a functional instance is then told something its ability does not make true. The theory's P4 has no exception for this. [outside: false-info]
3. It may be used at most once, on one good player, and need not be used; the game may end first. [E6; outside: storyteller, alignment]
4. Once used it has no ability for the rest of the game. [theory 2.3 (`spent`), E1]
5. Where an ability gives false information by its own rule, the Fibbin can make that information true: incorrect means other than what the ability prescribes. [outside: false-info]
6. Example: on the second night an Empath with two good neighbours is told 1; every other telling in the game is correct. [outside: false-info]
7. Example: a Virgin nominated by a Townsfolk still has the nominator executed, and a Monk's protection still holds: neither is a telling, so the Fibbin cannot touch it. A Ravenkeeper who dies at night may be told falsely. [P3; outside: false-info]
8. Example: a Savant is given two true statements where its ability prescribes one true and one false. [outside: false-info]

## Outside the theory

- **false-info**: a telling that is false by rule while the telling ability functions; "incorrect" for an ability whose correct output is itself partly false.
- **fabled**: an ability that acts on another ability's telling.
- **storyteller**: whether and when to use it.
- **alignment**: a good player.
