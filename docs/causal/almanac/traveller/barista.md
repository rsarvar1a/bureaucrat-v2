---
id: barista
name: Barista
type: traveller
ability: "Each night, the Storyteller chooses a player and one of two effects, lasting until dusk: 1) they are sober and healthy, cannot become drunk or poisoned, and are told only true information; or 2) their ability works twice. That player is told which. You are told nothing."
flags: []
outside: [storyteller, night-order, false-info, registration, win, other]
---

# Barista

## Official ability

> Each night, until dusk, 1) a player becomes sober, healthy & gets true info, or 2) their ability works twice. They learn which.

## Formal ability

> Each night, the Storyteller chooses a player and one of two effects, lasting until dusk: 1) they are sober and healthy, cannot become drunk or poisoned, and are told only true information; or 2) their ability works twice. That player is told which. You are told nothing.

- **"the Storyteller chooses a player and one of two effects"**: the official text does not say who chooses; the almanac says the Storyteller chooses both.
- **"cannot become drunk or poisoned"**: "becomes sober, healthy" both removes droison already on the player and stops any arriving before dusk.
- **"are told only true information"**: true even where another rule would make it false (a Vortox, a misregistration).
- **"That player is told which. You are told nothing."**: "They learn which" is the affected player; the Barista learns neither the player nor the effect.

## Instance

- Flags: none.
- Each night, for the Storyteller's p, one of: `field soberHealthy(p) [x, dusk]` or `field actsTwice(p) [x, dusk]` (names of our own).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | The Storyteller chooses p and an effect. `Wake(p)`; `Tell(p, "the Barista selected you", n)`, n ∈ {1, 2}. Nothing is addressed to holder(x). | n = 1: `field soberHealthy(p) [x, dusk]`. n = 2: `field actsTwice(p) [x, dusk]`. |

## Experiential

The Barista is never woken and is told nothing. Each night one player (any player at the table) is woken, shown that the Barista selected them, and shown one finger or two: a number in {1, 2}. By P1 and P4 this happens while the Barista is droisoned too, and what that player is shown then need not be true; the almanac does not rule on a droisoned Barista.

## Almanac

1. The Storyteller chooses the player and the effect each night; the Barista is told neither, and the affected player is told the effect. [E6; outside: storyteller]
2. A player whose ability works twice acts at their normal time: if woken at night they act, sleep, and are woken to act again. [outside: night-order]
3. A player whose ability works twice and whose once-per-game choice is already spent may make it again. [conflict: L11]
4. A player whose ability works twice and whose once-per-game choice is unspent may make it twice before dusk. [conflict: L11]
5. Under "works twice" an optional ability may be used twice and a mandatory one must be used twice. [outside: other]
6. A sober and healthy player has no droison in force on them until dusk, whatever droison fields target them, existing or new. [conflict: A8]
7. A sober and healthy player is told true information even with a Vortox in play. [outside: false-info]
8. A sober and healthy player is told true information even where an ability would make it false by registration (a Fortune Teller's false reading, a Spy, a Recluse). [outside: registration]
9. Each effect ends at dusk; the next night the Storyteller chooses afresh. [A7 expiry]
10. A Klutz whose ability works twice chooses two players on dying; if either is evil, evil wins. [outside: other, win]
11. A Witch whose ability works twice chooses twice in one night, and two players are cursed. [outside: other]

## Outside the theory

- **storyteller**: who is affected and how, with no rule to settle it.
- **night-order**: when the second use of a night ability is called.
- **false-info**: true information against the Vortox.
- **registration**: true information against misregistration.
- **win**: the Klutz example.
- **other**: a field that makes another ability's occasions run twice; a field that cancels droison (A8 has no exception); a spent choice restored (L11, E1).
