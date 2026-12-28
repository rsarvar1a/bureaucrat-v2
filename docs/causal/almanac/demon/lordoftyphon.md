---
id: lordoftyphon
name: Lord of Typhon
type: demon
ability: "Each night except the first, choose a player: they die. [Setup: +1 Minion, -? to +? Outsiders, no Minions in the bag. On the first night of the game the Storyteller chooses players in an unbroken line around you, at least one on each side: each becomes an evil Minion the Storyteller chooses.]"
flags: [setup]
outside: [setup, seating, alignment, storyteller, travellers, night-order, death]
---

# Lord of Typhon

## Official ability

> Each night*, choose a player: they die. [Evil characters are in a line. You are in the middle. +1 Minion. -? to +? Outsiders]

## Formal ability

> Each night except the first, choose a player: they die. [Setup: +1 Minion, -? to +? Outsiders, no Minions in the bag. On the first night of the game the Storyteller chooses players in an unbroken line around you, at least one on each side: each becomes an evil Minion the Storyteller chooses.]

- **"no Minions in the bag"**: the Minions are made on the first night from players dealt good characters.
- **"the Storyteller chooses"**: both which players and which Minion each is; the seats are forced by the line.
- **"an unbroken line around you, at least one on each side"**: "in a line … in the middle". The Lord of Typhon is never at an end of the line.
- **"On the first night of the game"**: a Lord of Typhon created later has no line.

## Instance

- Flags: `setup`.
- First night of the game, for each player p in the line and the Minion m the Storyteller gives them: `Change(p, m)`; p becomes evil.
- On the choice of p on a later night: `Die(p)`.
- Setup: every Minion token is removed and Townsfolk or Outsider tokens added; one Minion more than usual will be made; the number of Outsiders is the Storyteller's.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `firstNight` (of the game only) | For each player p in the line: `Wake(p)`; `Tell(p, "you are m, evil")`. Nothing to the holder. | `Change(p, m)`; p becomes evil. |
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. On the first night of the game the players next to the holder in the line are woken and shown "you are", a Minion token on the script (each a different one) and a thumbs-down; the holder is shown nothing by this ability.

## Almanac

1. All evil characters sit in one continuous line, and must do so at setup. [outside: setup, seating]
2. Evil Travellers and evil Townsfolk may be in the line and need not be. [outside: setup, seating, travellers]
3. The Lord of Typhon has an evil character on each side; it is not at an end of the line. [outside: seating]
4. There is one Minion more than the player count gives. [outside: setup]
5. Any number of Outsiders may be in play. [outside: setup]
6. The Storyteller chooses which players are Minions and which Minion each is. [E6; outside: storyteller]
7. A Lord of Typhon created after setup need not be in a line with the evil characters. [outside: setup]
8. Setup: all Minion tokens are removed and Townsfolk or Outsider tokens added. [outside: setup]
9. On the first night the players in the line are each shown a different Minion and a thumbs-down, and their tokens are changed; a player dealt an Outsider who is changed is no longer one. [E5; outside: alignment]
10. Minion Info and Demon Info follow as normal. [outside: night-order]
11. Each night except the first the Lord of Typhon chooses a player, who dies. [outside: death]

## Outside the theory

- **setup**: +1 Minion, free Outsider count, no Minions dealt, and a constraint on where characters sit.
- **seating**: a continuous line of neighbours with the holder inside it.
- **alignment**: the new Minions turn evil.
- **storyteller**: which players and which Minions.
- **travellers**: evil Travellers in the line.
- **night-order**: the changes come before Minion Info and Demon Info.
- **death**: the night kill.

## Jinxes

- Summoner: a summoned Lord of Typhon must neighbour a Minion, and their other neighbour becomes an evil Minion. [outside: jinx]
