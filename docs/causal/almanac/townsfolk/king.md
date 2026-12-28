---
id: king
name: King
type: townsfolk
ability: "Each night, if the dead players equal or outnumber the alive ones, you are told the character of 1 alive player. On your first night, the Demon is told that you are the King."
flags: []
outside: [night-order, storyteller, other, jinx]
---

# King

## Official ability

> Each night, if the dead equal or outnumber the living, you learn 1 alive character. The Demon knows you are the King.

## Formal ability

> Each night, if the dead players equal or outnumber the alive ones, you are told the character of 1 alive player. On your first night, the Demon is told that you are the King.

- **"if the dead players equal or outnumber the alive ones"**: a public condition, read when the King is called.
- **"the character of 1 alive player"**: "1 alive character": a character, with no player.
- **"On your first night, the Demon is told"**: "knows" is one telling to the Demon, on the first night the King exists.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given during the first night) | None to the holder. | `Wake` the Demon; `Tell(the Demon, "holder(x) is the King")`. |
| `night`, if the dead equal or outnumber the alive | `Wake`; `Tell` a character c. | None. Truth (P4): some alive player q has `registersAs(q, c)`. |

## Experiential

Each night on which the dead equal or outnumber the alive: woken, shown one character on the script. Not woken on other nights; the condition is public. Shown nothing about the Demon being told.

## Almanac

1. The King is not woken until the dead equal or outnumber the alive; from then, told one alive character each night. [P1, P4]
2. The count is taken when the King is called that night. [P2; outside: night-order]
3. The Demon is told who the King is on the first night; for a King created mid-game, that night. [E5, L12; outside: night-order, other]
4. The character told may be good or evil, and the same character may be told more than once. [P4]
5. Which alive character is the Storyteller's choice. [E6; outside: storyteller]
6. What a Choirboy learns when the Demon kills the King is the Choirboy's ability, not this one. [outside: other]

## Outside the theory

- **night-order**: when the Demon is told; when the count is taken.
- **storyteller**: which alive character.
- **other**: a `Tell` to a player who is not the holder; the sources do not say whether it is made when the King is not functional, or to a later Demon.
- **jinx**: the jinxes below.

## Jinxes

- Leviathan: if the Leviathan is in play and at least 1 player is dead, the King is told an alive character each night. [outside: jinx]
- Riot: if Riot is in play and at least 1 player is dead, the King is told an alive character each night. [outside: jinx]
