---
id: organgrinder
name: Organ Grinder
type: minion
ability: "While this ability functions, all players vote with their eyes closed and the vote tally is secret. Each night, choose whether you are drunk until dusk."
flags: [standing]
outside: [voting, public, jinx]
---

# Organ Grinder

## Official ability

> All players keep their eyes closed when voting and the vote tally is secret. Each night, choose if you are drunk until dusk.

## Formal ability

> While this ability functions, all players vote with their eyes closed and the vote tally is secret. Each night, choose whether you are drunk until dusk.

- **"While this ability functions"**: the secret vote is a standing state. It stops while the Organ Grinder is drunk, by their own choice or otherwise, or dead.
- **"choose whether you are drunk until dusk"**: a yes makes a drunkenness on the holder that this ability is the source of, ending at dusk.

## Instance

- Flags: `standing`.
- On a yes: `field droison(holder(x)) [x, dusk]`.
- Standing while functional: votes are taken eyes closed, uncounted aloud, with no tally and no "about to die" revealed.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` "drunk?"; `Choose` yes or no. | On yes: `field droison(holder(x)) [x, dusk]`. |
| `standing` | None. | Secret voting. |

## Experiential

Each night: woken, asked yes or no. Told nothing. Whether votes are then secret is public.

## Almanac

1. When a player is nominated, the players vote with their eyes closed. [outside: voting]
2. The Storyteller does not count the votes aloud and does not say how many voted. [outside: voting, public]
3. The Storyteller does not say which player is about to die. [outside: voting, public]
4. After nominations close the Storyteller says which player is executed, as usual. [outside: voting]
5. A dead player may vote once if they have a vote token; it is removed at the end of the day, not after the vote. [outside: voting]
6. If the Organ Grinder is drunk, votes are taken with eyes open. [A5, A6]
7. The chosen drunkenness holds although it suspends the ability that is its source. [A9, L9, R8]
8. The Storyteller does not say whether open voting means the Organ Grinder is dead or drunk: a dead one stops it too. [A4, A6; outside: public]
9. The drunkenness ends at dusk, and that night the Organ Grinder chooses again. [A7 expiry; P1]
10. If asked why eyes are closed, the Storyteller says an Organ Grinder is in play. Players may not find out who votes by touch or sound. [outside: public]

## Outside the theory

- **voting**: eyes-closed voting, the hidden tally, the vote token's timing.
- **public**: what the Storyteller does and does not announce.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: If the Alchemist has the Organ Grinder ability, the Organ Grinder is in play. If both are sober, both are drunk. [outside: jinx]
- Butler: If the Organ Grinder is causing eyes closed voting, the Butler may raise their hand to vote but their vote is only counted if their master voted too. [outside: jinx]
