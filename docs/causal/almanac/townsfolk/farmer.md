---
id: farmer
name: Farmer
type: townsfolk
ability: "When you die at night, the Storyteller chooses an alive player who registers as good: they become a Farmer and are told so."
flags: []
outside: [alignment, registration, storyteller]
trigger: "its holder's death at night"
sheet: reminder
---

# Farmer

## Official ability

> When you die at night, an alive good player becomes a Farmer.

## Formal ability

> When you die at night, the Storyteller chooses an alive player who registers as good: they become a Farmer and are told so.

- **"the Storyteller chooses"**: who picks the new Farmer.
- **"registers as good"**: the almanac lets a Spy who registers as good be chosen.
- **"become a Farmer"**: a character change (E5); the player's former ability is replaced.
- **"and are told so"**: the new Farmer is told; no Farmer is told who the others are.

## Instance

- Flags: none.
- On the holder's death at night: the Storyteller chooses an alive p who registers as good; `Change(p, Farmer)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` (at night) | None to the holder. | The Storyteller chooses an alive player p who registers as good. `Change(p, Farmer)`; `Wake(p)`; `Tell(p, "you are the Farmer")`. |

## Experiential

The holder is shown nothing, working or not. The chosen player is woken and shown "you are" and the Farmer. If the Farmer was droisoned when they died, nobody is woken.

## Almanac

1. When a Farmer dies at night another player becomes a Farmer: the trigger is judged at the tick before the death. [P2, E3, E5]
2. Only a good player can be chosen. [outside: alignment]
3. The new Farmer has a fresh printed instance; if they die at night, it creates another Farmer. [E5]
4. A Farmer who dies by day, such as by execution, creates nothing. [definition of the occasion]
5. A Farmer who has turned evil still creates a Farmer; a Townsfolk or Outsider who has turned evil cannot be chosen. [outside: alignment]
6. The player who becomes a Farmer is told so; Farmers are not told who each other are. [definition of the protocol]
7. The chosen player's former printed instance is `Replaced`: they no longer have that ability, and its ongoing effects end at once. [E5, L7, L8]
8. A Spy who registers as good may be chosen, and stays evil. [outside: registration, alignment]
9. Several Farmers may be in play, alive and dead; the characters the chosen players held are no longer in play. [E5]
10. Which player is the Storyteller's choice. [E6; outside: storyteller]

## Outside the theory

- **alignment**: good players, and that a change of character keeps alignment.
- **registration**: registering as good.
- **storyteller**: the choice of player.

## Jinxes

- Leviathan: each night except the first, the Leviathan chooses an alive good player (different to previous nights): a chosen Farmer uses their ability but does not die. [outside: jinx]
- Riot: the same, with Riot. [outside: jinx]
