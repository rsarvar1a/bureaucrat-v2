---
id: leviathan
name: Leviathan
type: demon
ability: "While this ability functions: when a second good player is executed, evil wins; at the end of day 5, if you are alive, evil wins. When the Leviathan enters play, all players are told that it is in play."
flags: [standing, public]
outside: [public, win, voting, alignment, protection, storyteller, other]
---

# Leviathan

## Official ability

> If more than 1 good player is executed, evil wins. All players know you are in play. After day 5, evil wins.

## Formal ability

> While this ability functions: when a second good player is executed, evil wins; at the end of day 5, if you are alive, evil wins. When the Leviathan enters play, all players are told that it is in play.

- **"when a second good player is executed"**: "more than 1", counted over the game by alignment at the moment of execution, whether or not the player died.
- **"at the end of day 5, if you are alive"**: "after day 5" is judged as day 5 ends and night begins; the almanac adds that the Leviathan must still be alive.
- **"When the Leviathan enters play, all players are told"**: "all players know", at the start of the game or when one is created mid-game.
- No night kill: the official text has none.

## Instance

- Flags: `standing`, `public`.
- On instantiation: `Tell(every player, "the Leviathan is in play")`.
- Reads the day number and a count of executed good players.
- Standing: on the second execution of a good player, evil wins; at dusk of day 5, evil wins.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (announced at dawn of day 1 at setup) | `Tell(every player, "the Leviathan is in play")`. The Storyteller may repeat it each day with the day number. | None. |
| `onExecution` of a good player | None. | If a good player was already executed this game: evil wins. |
| `day` 5, at dusk | None. | If holder(x) is alive: evil wins. |

## Experiential

The holder is never woken by this ability and is asked nothing. Every player, the holder included, is told in public that the Leviathan is in play, once when it enters play and optionally each day with the day number. The domain is that one statement, so by P1 it is made whether or not the Leviathan is functional; the almanac does not address a droisoned Leviathan.

## Almanac

1. All players are told the Leviathan is in play, also when one is created mid-game. [P1, E5; outside: public]
2. Any number of evil players may be executed; the second execution of a good player makes evil win. [outside: win, voting]
3. Only the executed player's alignment at the time of the execution matters, not their character. [outside: alignment]
4. When day 5 ends and night begins, evil wins if the Leviathan is alive. [A4, A6; outside: win]
5. Every execution counts, whether or not the player dies and however it came about (a Virgin's, a Mutant's, one a Pacifist survives). [outside: voting, protection]
6. The announcement is made just after dawn on the first day; the Storyteller may repeat it each day with the day number. [outside: public, storyteller]
7. The Storyteller tracks the day number and whether a good player has been executed. [outside: other]

## Outside the theory

- **public**: a telling to every player.
- **win**: both ways evil wins.
- **voting**: what counts as an execution.
- **alignment**: good players, judged at execution.
- **protection**: an executed player who lives.
- **storyteller**: repeating the announcement.
- **other**: the day number, and a count of past executions, as things an ability reads.

## Jinxes

- Banshee: each night except the first, the Leviathan chooses an alive good player, different from previous nights: a chosen Banshee dies and gains her ability. [outside: jinx]
- Exorcist: if the Leviathan nominates and executes the Exorcist-chosen player, good wins. [outside: jinx]
- Farmer: each night except the first, the Leviathan chooses an alive good player, different from previous nights: a chosen Farmer uses their ability and does not die. [outside: jinx]
- Grandmother: if the Leviathan is in play and the Grandchild dies by execution, evil wins. [outside: jinx]
- Hatter: the Leviathan cannot enter play after day 5. [outside: jinx]
- Innkeeper: if the Leviathan nominates and executes an Innkeeper-protected player, good wins. [outside: jinx]
- King: if the Leviathan is in play and at least 1 player is dead, the King is told an alive character each night. [outside: jinx]
- Mayor: if the Leviathan and the Mayor are alive on day 5 and no execution occurs, good wins. [outside: jinx]
- Monk: if the Leviathan nominates and executes the Monk-protected player, good wins. [outside: jinx]
- Pit-Hag: the Leviathan cannot enter play after day 5. [outside: jinx]
- Ravenkeeper: each night except the first, the Leviathan chooses an alive player, different from previous nights: a chosen Ravenkeeper uses their ability and does not die. [outside: jinx]
- Sage: each night except the first, the Leviathan chooses an alive good player, different from previous nights: a chosen Sage uses their ability and does not die. [outside: jinx]
- Soldier: if the Leviathan nominates and executes the Soldier, good wins. [outside: jinx]
