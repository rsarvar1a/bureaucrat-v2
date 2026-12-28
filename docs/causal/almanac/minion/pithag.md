---
id: pithag
name: Pit-Hag
type: minion
ability: "Each night except the first, choose a player and a character: if that character is not in play, the player becomes it permanently and is told. If a Demon is made this way, the Storyteller chooses who dies and who cannot die tonight."
flags: []
outside: [alignment, death, protection, storyteller, win, jinx]
---

# Pit-Hag

## Official ability

> Each night*, choose a player & a character they become (if not in play). If a Demon is made, deaths tonight are arbitrary.

## Formal ability

> Each night except the first, choose a player and a character: if that character is not in play, the player becomes it permanently and is told. If a Demon is made this way, the Storyteller chooses who dies and who cannot die tonight.

- **"Each night except the first"**: the asterisk, written out.
- **"if that character is not in play"**: any character may be pointed at; one already in play does nothing.
- **"becomes it permanently and is told"**: a character change (E5), with the telling to the changed player.
- **"the Storyteller chooses who dies and who cannot die tonight"**: "deaths tonight are arbitrary".

## Instance

- Flags: none.
- On the choice of p and c, if no player is c: `Change(p, c)`.
- If c is a Demon: for the rest of the night the Storyteller may `Die(q)` or `field protected(q) [x, dawn]` for any players q.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player and a character; `Choose` p, c. | If c is not in play: `Change(p, c)`; `Wake(p)`; `Tell(p, "you are c")`. If c is a Demon: deaths tonight are the Storyteller's. |

## Experiential

Each night except the first: woken, asked for a player and a character, answers any player at the table and any character on the script. Told nothing, and not told whether anything happened. A droisoned Pit-Hag chooses the same way and nobody changes (P1, P3).

## Almanac

1. Each night except the first the Pit-Hag chooses a player and a character for them to become. [P1]
2. If the chosen character is in play, nothing happens. [definition of the effect; theory 9.1]
3. Otherwise the player's token is replaced by the new character's, and the player is woken and shown it. [E5]
4. The player's alignment does not change. [outside: alignment]
5. If a Demon is created, the Storyteller may kill or protect any players for the rest of the night. [outside: death, protection, storyteller]
6. Deaths added this way are attacks by the Pit-Hag. [outside: death]
7. The Storyteller may wake the Demon, take its choice, and decide that nobody dies. [outside: storyteller, death]
8. A created character that learns or does something at the start does so on being created (an Evil Twin and their twin are woken that night). [E2, P2]
9. A good player made a Demon is a good Demon, and every Demon must die for good to win. [outside: alignment, win]

## Outside the theory

- **alignment**: that a changed player keeps theirs.
- **death**: arbitrary deaths; whose attack they are.
- **protection**: arbitrary protection.
- **storyteller**: who dies when a Demon is made.
- **win**: two Demons.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Cult Leader: If the Pit-Hag turns an evil player into the Cult Leader, they can't turn good due to their own ability. [outside: jinx]
- Damsel: If a Pit-Hag creates a Damsel, the Storyteller chooses which player it is. [outside: jinx]
- Goon: If the Pit-Hag turns an evil player into the Goon, they can't turn good due to their own ability. [outside: jinx]
- Heretic: Only 1 jinxed character can be in play. [outside: jinx]
- Leviathan: The Leviathan cannot enter play after day 5. [outside: jinx]
- Ogre: If the Pit-Hag turns an evil player into the Ogre, they can't turn good due to their own ability. [outside: jinx]
- Politician: If the Pit-Hag turns an evil player into the Politician, they can't turn good due to their own ability. [outside: jinx]
- Summoner: If the Summoner creates a second living Demon, deaths tonight are arbitrary. [outside: jinx]
- Village Idiot: If there is a spare token, the Pit-Hag can create an extra Village Idiot. If so, the drunk Village Idiot might change. [outside: jinx]
