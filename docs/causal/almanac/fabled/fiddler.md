---
id: fiddler
name: Fiddler
type: fabled
ability: "Once per game, when the Storyteller chooses, the Demon secretly chooses a player of the opposing alignment. Then all players, alive or dead, vote on which of these 2 players wins: their team wins, and on a tie evil wins. No ability affects the vote, and no ability can be used once this begins."
flags: [once, public]
outside: [fabled, storyteller, alignment, public, voting, travellers, win, other]
---

# Fiddler

## Official ability

> Once per game, the Demon secretly chooses an opposing player: all players choose which of these 2 players win.

## Formal ability

> Once per game, when the Storyteller chooses, the Demon secretly chooses a player of the opposing alignment. Then all players, alive or dead, vote on which of these 2 players wins: their team wins, and on a tie evil wins. No ability affects the vote, and no ability can be used once this begins.

- **"when the Storyteller chooses"**: the almanac: the Storyteller activates it when the game must end.
- **"of the opposing alignment"**: the almanac: a good Demon must choose an evil player.
- **"on a tie evil wins", "No ability affects the vote", "no ability can be used"**: all three are almanac rulings the official sentence leaves out.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `once`, `public`.
- On activation: every other instance stops presenting and functioning (the theory has no such switch). The Demon's choice of q; a public vote; the game ends.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| once, at a time the Storyteller chooses | All players close their eyes. `Wake(Demon)`; `Ask` a player; `Choose(Demon, q)`. `Tell(all, "the Demon's player and q are in a fiddle contest")`, without characters. After a minute or two, one vote for each of the two. | The player with more votes wins and their team wins; on a tie evil wins. The game ends. |

## Experiential

The Demon: woken once, asked for a player, answers any player at the table other than themself (the answer must be a player of the opposing alignment). All players: told in public which two players are in the contest, not their characters, then vote. The holder is the Storyteller, so a droisoned Demon is asked and their choice stands all the same (A5).

## Almanac

1. The Storyteller may add the Fiddler at any time, declaring when the game will end, and activates it when the game must end. [E6; outside: fabled, storyteller]
2. The Demon chooses a good player; a good Demon chooses an evil player. [outside: alignment]
3. The contest is announced by player, never by character. [outside: public]
4. Every player may vote, the dead included; it is not an execution vote. [outside: voting]
5. No ability affects the vote (a Thief steals none, a Voudon changes nothing), as with an exile. [outside: voting, travellers]
6. Once the Fiddler is activated no player can use an ability: instances that still present have occasions that do not run. [conflict: P1]
7. The player with more votes wins and their whole team wins with them; on a tie the evil team wins. The game ends. [outside: win]
8. Example: added thirty minutes before a forced end and activated after twenty-five; the players vote for the good player and good wins. [outside: win]
9. Example: added to end a stalemate in which nobody nominates and the Demon chooses dead players each night. [outside: fabled]

## Outside the theory

- **fabled**: an ability activated by the Storyteller that addresses the Demon and then every player.
- **storyteller**: when to add and activate it.
- **alignment**: the opposing alignment; teams.
- **public**: the announcement of the contest.
- **voting**: a vote that is not for an execution and that no ability affects.
- **travellers**: the comparison with exile.
- **win**: the game ending and who wins.
- **other**: switching off every other ability at once.
