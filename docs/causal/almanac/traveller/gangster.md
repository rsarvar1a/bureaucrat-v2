---
id: gangster
name: Gangster
type: traveller
ability: "Once per day, you may publicly ask your 2 alive neighbours whether they agree to a kill. If one agrees, the other dies; if both agree, you choose which of the two dies; if neither agrees, nobody dies. You cannot use this again that day."
flags: [public]
outside: [seating, death, protection, public, win, other]
---

# Gangster

## Official ability

> Once per day, you may choose to kill an alive neighbor, if your other alive neighbor agrees.

## Formal ability

> Once per day, you may publicly ask your 2 alive neighbours whether they agree to a kill. If one agrees, the other dies; if both agree, you choose which of the two dies; if neither agrees, nobody dies. You cannot use this again that day.

- **"your 2 alive neighbours"**: the nearest alive player in each direction.
- **"If one agrees, the other dies"**: the neighbour who agrees is never the one killed, unless both agree.
- **"if both agree, you choose"**: the almanac settles the case the official text leaves open.
- **"You cannot use this again that day"**: the use is the declaration to the Storyteller, whatever comes of it.

## Instance

- Flags: `public`.
- Creates no instance and no field. On an agreement: `Die(q)` for the neighbour q to be killed.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, once | holder(x) declares to the Storyteller. `Ask` each alive neighbour: yes or no; `Choose`. If both yes: `Ask` holder(x) which; `Choose`. | `Die(q)` for the neighbour who did not agree, or the one holder(x) chose. |

## Experiential

Not woken. Used in public, so its holder is shown nothing in private. Once each day the holder may declare; each of the two alive neighbours answers yes or no; if both say yes the holder names one of the two. A droisoned holder may still declare; the theory gives that the declaration is taken (P1) and nothing follows from it (P3). The almanac does not say how the Storyteller presents this to the table.

## Almanac

1. The Gangster's neighbours for this ability are the nearest alive player clockwise and the nearest alive player anticlockwise; dead players are skipped. [outside: seating]
2. The agreement must be heard and confirmed by the Storyteller; without the Storyteller present there is no kill. [outside: public]
3. Once an agreement is reached the ability cannot be used again that day, even if the player to be killed did not die because an ability protected them. [definition of the occasion; outside: protection]
4. If both alive neighbours agree to kill the other, the Gangster chooses which dies. [E6]
5. If neither alive neighbour agrees when asked by the Storyteller, the ability cannot be used again that day. [definition of the occasion]
6. What the Gangster says to a neighbour before declaring is not a use: a neighbour who declined in conversation may still be the one killed when the other agrees. [outside: public]
7. The death is an ordinary death: killing the Demon this way can end the game. [outside: death, win]

## Outside the theory

- **seating**: alive neighbours.
- **death**: the kill.
- **protection**: a kill that is prevented.
- **public**: a declaration and an agreement made before the Storyteller.
- **win**: the example where the Demon dies.
- **other**: an `Ask` and `Choose` addressed to players who are not the holder.
