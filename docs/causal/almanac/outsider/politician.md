---
id: politician
name: Politician
type: outsider
ability: "When the game ends, if the Storyteller judges you the player most responsible for your team losing, you change alignment and win, even if dead."
flags: [worksWhenDead]
outside: [win, alignment, storyteller, other]
---

# Politician

## Official ability

> If you were the player most responsible for your team losing, you change alignment & win, even if dead.

## Formal ability

> When the game ends, if the Storyteller judges you the player most responsible for your team losing, you change alignment and win, even if dead.

- **"When the game ends"**: the occasion the almanac gives.
- **"the Storyteller judges"**: who decides "most responsible".

## Instance

- Flags: `worksWhenDead`.
- At the end of the game: if the Storyteller so judges, `alignment(holder(x))` flips and the holder wins.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| at the end of the game, if the holder's team lost | None. | The Storyteller chooses whether the holder was most responsible. If so: the holder changes alignment and wins. |

## Experiential

Nothing: never woken, asked or told. A droisoned Politician is shown the same nothing.

## Almanac

1. When the game ends, a Politician who was responsible for good losing turns evil and wins with evil. [outside: win, alignment]
2. The Storyteller is the judge. The bar: more responsible for the loss than any other good player, and preferably than any one evil player; spreading false information or voting for good players is usually not enough. [outside: storyteller]
3. The Politician may still win with their own team in the normal way. [outside: win]
4. A droisoned Politician cannot change teams. [P3, L3]
5. An evil Politician who plays a large part in evil losing turns good and wins with good. [outside: win, alignment]
6. A Politician who persuades the last three players not to execute, when evil wins by that, wins. [outside: win, storyteller]
7. A Politician who gave bad advice on a day the group lost by its own actions does not change and loses. [outside: storyteller]
8. A Politician who has the Storyteller executed by bluffing as the Atheist wins with evil. [outside: win, storyteller]

## Outside the theory

- **win**: winning and losing.
- **alignment**: changing alignment.
- **storyteller**: the judgement of responsibility.
- **other**: an occasion at the end of the game.

## Jinxes

- Boffin: the Demon cannot have the Politician ability. [outside: jinx]
- Legion: the Politician might register as evil to Legion. [outside: jinx]
- Pit-Hag: an evil player turned into the Politician cannot turn good by their own ability. [outside: jinx]
- Vizier: the Politician might register as evil to the Vizier. [outside: jinx]
