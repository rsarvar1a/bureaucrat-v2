---
id: cacklejack
name: Cacklejack
type: traveller
ability: "Each day, choose a player. Each night except the first, the Storyteller chooses a player other than the one you chose, and a character that player is not: they become that character and are told so."
flags: []
outside: [storyteller, public, night-order]
---

# Cacklejack

## Official ability

> Each day, choose a player: a different player changes character tonight.

## Formal ability

> Each day, choose a player. Each night except the first, the Storyteller chooses a player other than the one you chose, and a character that player is not: they become that character and are told so.

- **"Each night except the first"**: there is no day before the first night, and the almanac has the change on every other night.
- **"the Storyteller chooses"**: both who changes and into what are the Storyteller's.
- **"a player other than the one you chose"**: "a different player": the Cacklejack's choice names who is safe, nothing more.
- **"become that character"**: a character change (E5): a fresh instance, whose own start happens then.

## Instance

- Flags: none.
- On the day choice of p: `field notMe(p) [x, next dawn]` (a name of our own).
- At night: the Storyteller chooses q without `notMe` and a character c ≠ `character(q)`; `Change(q, c)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day` | holder(x) chooses a player p, publicly or privately. | `field notMe(p) [x, next dawn]`. |
| `nightAfterFirst` | None addressed to holder(x). | The Storyteller chooses q ≠ p and c; `Change(q, c)`; `Wake(q)`; `Tell(q, "you are c")`. |

## Experiential

Each day: names one player, any player at the table, to the Storyteller or aloud. Never woken; told nothing. A droisoned Cacklejack chooses as usual and nobody changes character by this ability (P3); the Cacklejack is not told either way.

## Almanac

1. The Storyteller chooses which one player changes character each night; that player may be good or evil, dead or alive. [E6; outside: storyteller]
2. The Storyteller chooses the character, which may be in play or not in play. [E6; outside: storyteller]
3. The player the Cacklejack chose that day is not the one changed that night. [definition of the choice]
4. The Cacklejack may choose publicly or privately, but must choose during the day. [outside: public]
5. A changed player has a fresh instance of the new ability, and its start happens at once: a player who becomes the Chef on night 3 is told a number then; one who becomes the Clockmaker is told a number then. [E5, E2, P1]
6. A player changed from the Drunk is told the new character and nothing else; no event tells them they are now sober. [E5; theory 8]
7. A Demon may be changed into another Demon. [E5]
8. The change may be made at any point in the night; the night order is a guide. [outside: night-order]

## Outside the theory

- **storyteller**: who changes and into what.
- **public**: a choice the holder may make aloud or privately by day.
- **night-order**: when in the night the change happens.
