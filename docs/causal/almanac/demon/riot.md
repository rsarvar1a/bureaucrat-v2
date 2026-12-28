---
id: riot
name: Riot
type: demon
ability: "On day 3, each Minion becomes Riot. On day 3, a nominated player dies at once, then must at once nominate an alive player, even if dead; if they do not, the Storyteller nominates for them. If nobody nominates on day 3, the Storyteller makes the first nomination."
flags: [public]
outside: [voting, death, win, public, storyteller, other]
---

# Riot

## Official ability

> On day 3, Minions become Riot & nominees die but nominate an alive player immediately. This must happen.

## Formal ability

> On day 3, each Minion becomes Riot. On day 3, a nominated player dies at once, then must at once nominate an alive player, even if dead; if they do not, the Storyteller nominates for them. If nobody nominates on day 3, the Storyteller makes the first nomination.

- **"each Minion becomes Riot"**: a character change (E5) of every Minion.
- **"dies at once, then must at once nominate"**: the death comes first; the nomination is made by a player who may now be dead.
- **"if they do not, the Storyteller nominates for them"**, **"the Storyteller makes the first nomination"**: what "this must happen" means.
- No night kill: the official text has none.

## Instance

- Flags: `public`.
- Reads the day number.
- Day 3 (or the night before): for every Minion m, `Change(m, Riot)`.
- Day 3, on each nomination of p: `Die(p)`; then p nominates an alive player, or the Storyteller does.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| night 3, or day 3 as nominations open | The Storyteller may `Wake` each Minion m; `Tell(m, "you are Riot")`. | `Change(m, Riot)` for every Minion m. |
| `onNomination`, day 3 | In public: the nominee p is declared dead; a count of "3, 2, 1"; p names an alive player, or the Storyteller names one. | `Die(p)`. Then the named player is nominated. |
| `day` 3, if nobody nominates | In public: the Storyteller nominates a player. | That player is nominated. |

## Experiential

The holder is never woken by this ability and is told nothing in private. On night 3 each Minion may be woken and shown "you are" and the Riot token. On day 3 everything is public: a nominee is declared dead and asked to name an alive player within a count of three. The almanac does not say what a droisoned Riot changes.

## Almanac

1. On day 3 every nominated player dies at once. [outside: voting, death]
2. The dead nominee then nominates, although dead. [outside: voting]
3. They must nominate at once or lose the chance; the Storyteller counts "3, 2, 1", and nominates for them if they do not. [outside: voting, public, storyteller]
4. Good wins when all Riot players are dead. [outside: win]
5. If the last Riot dies leaving two players alive, there is no further nomination and good wins. [outside: win]
6. If nobody nominates on day 3, the Storyteller makes the first nomination. [outside: voting, storyteller]
7. Minions become Riot on night 3 or as nominations open on day 3, at the Storyteller's choice; each may be woken on night 3 and told. [E5, E6; outside: storyteller]
8. A Minion who becomes Riot has a fresh Riot instance and its Minion ability is gone. [E5, L7]
9. The chain goes on until all Riot are dead or just two players are alive; the Storyteller then declares the winner. [outside: win, voting]
10. The Storyteller tracks the day number from day 1. [outside: other]

## Outside the theory

- **voting**: nominations that kill, nominations by the dead and by the Storyteller.
- **death**: death on nomination.
- **win**: when the riot ends and who has won.
- **public**: the whole ability is played in public.
- **storyteller**: when Minions change; nominating in a player's place.
- **other**: the day number as something an ability reads.

## Jinxes

- Atheist: during a riot, if the Storyteller is nominated, players vote. If the Storyteller is about to die, the game ends; if not, they nominate again. [outside: jinx]
- Banshee: each night except the first, Riot chooses an alive good player, different from previous nights: a chosen Banshee dies and gains her ability. [outside: jinx]
- Exorcist: if Riot nominates and executes the Exorcist-chosen player, good wins. [outside: jinx]
- Farmer: each night except the first, Riot chooses an alive good player, different from previous nights: a chosen Farmer uses their ability and does not die. [outside: jinx]
- Grandmother: if Riot is in play and the Grandchild dies by execution, evil wins. [outside: jinx]
- Innkeeper: if Riot nominates and executes an Innkeeper-protected player, good wins. [outside: jinx]
- King: if Riot is in play and at least 1 player is dead, the King is told an alive character each night. [outside: jinx]
- Mayor: the Mayor may choose to stop the riot. If only 1 Riot is alive then, good wins; otherwise evil wins. [outside: jinx]
- Monk: if Riot nominates and executes the Monk-protected player, good wins. [outside: jinx]
- Ravenkeeper: each night except the first, Riot chooses an alive good player, different from previous nights: a chosen Ravenkeeper uses their ability and does not die. [outside: jinx]
- Sage: each night except the first, Riot chooses an alive good player, different from previous nights: a chosen Sage uses their ability and does not die. [outside: jinx]
- Soldier: if Riot nominates and executes the Soldier, good wins. [outside: jinx]
