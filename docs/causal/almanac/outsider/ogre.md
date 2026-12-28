---
id: ogre
name: Ogre
type: outsider
ability: "On your first night, choose a player other than yourself: you become their alignment, even if drunk or poisoned. You are not told which alignment that is."
flags: [ignoresOwnDroison]
outside: [alignment, night-order, storyteller]
---

# Ogre

## Official ability

> On your 1st night, choose a player (not yourself): you become their alignment (you don't know which) even if drunk or poisoned.

## Formal ability

> On your first night, choose a player other than yourself: you become their alignment, even if drunk or poisoned. You are not told which alignment that is.

- **"your first night"**: the first night this ability exists, so an Ogre made mid-game chooses that night.
- **"You are not told"**: "(you don't know which)" is the absence of a `Tell`.
- **"you become"**: a change made once, at the choice; it does not follow the chosen player afterwards.

## Instance

- Flags: `ignoresOwnDroison`.
- On the choice of p: `alignment(holder(x)) := alignment(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `firstNight` of x | `Wake`; `Ask` a player; `Choose` p ≠ holder(x). | `alignment(holder(x)) := alignment(p)`. No `Tell`. |

## Experiential

On the first night the ability exists: woken, asked for a player, answers any player at the table other than themself. Told nothing. A droisoned Ogre is shown the same, and the effect happens too.

## Almanac

1. The choice stands and takes effect even if the Ogre was droisoned when choosing. [A5, L3 with `ignoresOwnDroison`]
2. The Ogre becomes the chosen player's alignment at once, on the first night. [P3; outside: alignment]
3. The Ogre is not told their alignment at the start of the game. [outside: alignment]
4. If the Ogre's alignment changes by other means, the Ogre is told the new one, as any player is. [outside: alignment]
5. An Ogre created mid-game chooses that night and becomes that player's alignment. [E5, P1; outside: night-order]
6. If the chosen player later changes alignment, the Ogre does not. [R1]
7. Optional rule: the Ogre is always the alignment of the chosen player, changes when they do, and is not told. [outside: storyteller, alignment]

## Outside the theory

- **alignment**: changing alignment, and a change the player is not told of.
- **night-order**: the night a mid-game Ogre chooses.
- **storyteller**: the optional rule that the Ogre follows their friend.

## Jinxes

- Boffin: the Demon cannot have the Ogre ability. [outside: jinx]
- Pit-Hag: an evil player turned into the Ogre cannot turn good by their own ability. [outside: jinx]
- Recluse: if the Recluse registers as evil to the Ogre, the Ogre is told they are evil. [outside: jinx]
- Spy: the Spy registers as evil to the Ogre. [outside: jinx]
