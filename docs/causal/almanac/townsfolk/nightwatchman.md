---
id: nightwatchman
name: Nightwatchman
type: townsfolk
ability: "Once per game, at night, choose a player: they are told that you are the Nightwatchman."
flags: [once]
outside: [night-order, false-info, other]
---

# Nightwatchman

## Official ability

> Once per game, at night, choose a player: they learn you are the Nightwatchman.

## Formal ability

> Once per game, at night, choose a player: they are told that you are the Nightwatchman.

- **"they are told that you are the Nightwatchman"**: "learn", as a telling to the chosen player: which player, and the Nightwatchman character.

## Instance

- Flags: `once`.
- On the choice of p: `Wake(p)`; `Tell(p, holder(x) is the Nightwatchman)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a player p. | `Wake(p)`; `Tell(p, holder(x) is the Nightwatchman)`. |

## Experiential

Each night until spent: woken, asked, answers no or any player at the table. Told nothing. After choosing: not woken again. A droisoned Nightwatchman chooses in the same way; the chosen player is not woken and learns nothing, and the choice is spent (P3, L11). The chosen player's experience: woken once, shown the Nightwatchman token and pointed to one player at the table.

## Almanac

1. The chosen player is woken and told which player the Nightwatchman is. [P3; outside: other]
2. The Nightwatchman and the chosen player are woken separately. [outside: night-order]
3. The Nightwatchman chooses which night to act: each night until spent they may answer no. [P1, L11]
4. After choosing, the Nightwatchman is not woken again. [L11]
5. If the Nightwatchman is droisoned, the chosen player is not woken and learns nothing: the telling is an effect, not part of the holder's protocol. [P3]
6. With a Vortox in play, the chosen player is told that some other player is the Nightwatchman, although the Nightwatchman ability is functional. [outside: false-info]

## Outside the theory

- **night-order**: when the chosen player is woken.
- **false-info**: a functional ability's telling made false by the Vortox, which P4 forbids as written.
- **other**: a `Tell` to a player who is not the holder, as an effect: the theory's P4 covers a telling in the holder's protocol, and its Boffin tells the Demon whether or not functional.
