---
id: kazali
name: Kazali
type: demon
ability: "Each night except the first, choose a player: they die. On the first night of the game, choose a player and a Minion character not yet chosen, until the usual number of Minions is reached: each becomes that Minion and evil. [No Minions in the bag. -? to +? Outsiders]"
flags: [setup]
outside: [setup, alignment, night-order, death, storyteller, other]
---

# Kazali

## Official ability

> Each night*, choose a player: they die. [You choose which players are which Minions. -? to +? Outsiders]

## Formal ability

> Each night except the first, choose a player: they die. On the first night of the game, choose a player and a Minion character not yet chosen, until the usual number of Minions is reached: each becomes that Minion and evil. [No Minions in the bag. -? to +? Outsiders]

- **"On the first night of the game"**: the choosing belongs to setup and the first night, not to becoming the Kazali; a Kazali created later does not choose.
- **"a Minion character not yet chosen"**: only Minions on the script, no duplicates.
- **"until the usual number of Minions is reached"**: how many are chosen.
- **"each becomes that Minion and evil"**: a character change (E5) with a change of alignment.
- **"No Minions in the bag"**: the setup change the bracket implies; the Minion tokens are replaced by Townsfolk or Outsider tokens.

## Instance

- Flags: `setup`.
- First night, for each chosen pair (p, m): `Change(p, m)`; p becomes evil.
- On the choice of p on a later night: `Die(p)`.
- Setup: every Minion token is removed and Townsfolk or Outsider tokens added; the number of Outsiders is the Storyteller's.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `firstNight` (of the game only) | `Wake`; repeat until the usual number of Minions: `Ask` a player and a Minion; `Choose` (p, m). For each: `Wake(p)`; `Tell(p, "you are m, evil")`. | `Change(p, m)`; p becomes evil. |
| `nightAfterFirst` | `Wake`; `Ask` a player; `Choose` p. | `Die(p)`. |

## Experiential

On the first night of the game: woken, asked repeatedly for a player and a Minion; answers a player at the table and a Minion character on the script not already answered, as many times as the player count has Minions. Each chosen player is woken and shown "you are", the Minion token and a thumbs-down; the Kazali may be awake or asleep for that. Each night except the first: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing.

## Almanac

1. A Kazali created after the first night does not choose Minions: the occasion is the first night of the game, not `onInstantiation`. [outside: setup]
2. A chosen player's former character is not in play after the change, so the Storyteller may give it to the Demon as a bluff. [E5; outside: other]
3. The choosing counts as both setup and the first night. [outside: setup, night-order]
4. The Storyteller may keep the Kazali awake or put it to sleep while telling each new Minion. [outside: storyteller]
5. Only Minion characters on the script may be chosen, each at most once. [experiential domain; P1]
6. Any player may be chosen, and the change happens whatever that player's ability says about being chosen or attacked. [outside: setup]
7. The chosen player's printed instance is replaced by a fresh instance of the Minion; what depended on the old character being in play no longer finds it (a Huntsman has no Damsel). [E5, L7]
8. Each chosen player becomes evil and is told their Minion and alignment. [outside: alignment]
9. Setup: all Minion tokens are removed and Townsfolk or Outsider tokens added; the number of Outsiders may go up or down. [outside: setup]
10. Each night except the first the Kazali chooses a player, who dies. [outside: death]

## Outside the theory

- **setup**: no Minions dealt; Outsider count; an ability that acts in setup and on the first night at once, before other abilities respond.
- **alignment**: the new Minions turn evil.
- **night-order**: where on the first night the choosing falls.
- **death**: the night kill.
- **storyteller**: whether the Kazali stays awake while Minions are told.
- **other**: Demon bluffs.

## Jinxes

- Bounty Hunter: if the Kazali turns the Bounty Hunter into a Minion, no evil Townsfolk is created. [outside: jinx]
- Marionette: a Marionette that would be in play enters play after the Demon and must start as their neighbour. [outside: jinx]
- Summoner: if the Summoner creates a second living Demon, deaths that night are arbitrary. [outside: jinx]
