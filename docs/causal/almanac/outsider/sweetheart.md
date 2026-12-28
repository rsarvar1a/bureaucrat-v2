---
id: sweetheart
name: Sweetheart
type: outsider
ability: "When you die, the Storyteller chooses 1 player: they are drunk from then on, even while you are dead."
flags: [worksWhenDead]
outside: [storyteller]
trigger: "its holder's death"
sheet: reminder
---

# Sweetheart

## Official ability

> When you die, 1 player is drunk from now on.

## Formal ability

> When you die, the Storyteller chooses 1 player: they are drunk from then on, even while you are dead.

- **"the Storyteller chooses"**: who picks the player.
- **"from then on"**: the drunkenness has no expiry.
- **"even while you are dead"**: the almanac says the ability works while the Sweetheart is dead and is not lost.

## Instance

- Flags: `worksWhenDead` (almanac; theory 9.1, R59).
- On death: the Storyteller chooses p; `field droison(p) [x, none]` (theory 9.1).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` | None. | The Storyteller chooses p. `field droison(p) [x, none]`. |

## Experiential

Nothing: never woken, asked or told. A droisoned Sweetheart who dies is shown the same nothing; by P3 nobody is made drunk.

## Almanac

1. The Storyteller chooses which player is drunk; any player may be chosen, a Minion or the Demon included. [E6; outside: storyteller]
2. The player is drunk at once when the Sweetheart dies, and for the rest of the game unless the dead Sweetheart's ability stops working or is replaced. [E3, P10; A7 with no expiry; L49]
3. The ability works while the Sweetheart is dead; the Sweetheart does not lose it when dead. While the dead Sweetheart is droisoned the chosen player is sober, and if the dead Sweetheart becomes another character the drunkenness ends. [A4, A9, E5; R59, L49]
4. A Mathematician made drunk this way may be given false information at night. [P4]
5. A Mutant made drunk this way may say they are the Mutant safely, and cannot tell that they may. [P3, L5]
6. A Demon made drunk this way kills nobody with their attack. [P3]

## Outside the theory

- **storyteller**: the choice of player.
