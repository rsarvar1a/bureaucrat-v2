---
id: fortuneteller
name: Fortune Teller
type: townsfolk
ability: "Each night, choose 2 players: you are told whether either registers as a Demon: yes or no. One good player, chosen by the Storyteller before the first night and the same all game, registers as a Demon to you."
flags: []
outside: [registration, alignment, storyteller]
---

# Fortune Teller

## Official ability

> Each night, choose 2 players: you learn if either is a Demon. There is a good player that registers as a Demon to you.

## Formal ability

> Each night, choose 2 players: you are told whether either registers as a Demon: yes or no. One good player, chosen by the Storyteller before the first night and the same all game, registers as a Demon to you.

- **"you are told … yes or no"**: the domain of the telling, which a droisoned Fortune Teller is still shown (R12).
- **"registers as a Demon"**: the answer reads registration, the official text's own word for the Red Herring.
- **"chosen by the Storyteller before the first night and the same all game"**: who picks the Red Herring, when, and for how long.
- **"to you"**: the registration is read by this instance only.

## Instance

- Flags: none. Compound (A13): one delegate, made if x functions when it is made.
- The delegate, at x's first call: the Storyteller chooses a good player q (the holder allowed); `field mark(q, redherring) [delegate, none]`.
- While x functions, the player marked registers as a Demon, to x alone.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| the delegate's, at x's first call | The Storyteller chooses a good player q. | `field mark(q, redherring)`, whether or not x functions there. |
| `night` | `Wake`; `Ask` 2 players; `Choose` p1, p2; `Tell` yes or no. | None. Truth (P4): yes iff p1 or p2 registers as a Demon to x at the tick judged. |

## Experiential

Each night: woken, asked for 2 players, answers any two players at the table (alive or dead, themself allowed), then shown a nod or a shake: yes or no. Never told who the Red Herring is. A droisoned Fortune Teller is asked and answered in the same way; the answer need not be true (P4).

## Almanac

1. The answer is yes iff at least one of the two chosen players registers as a Demon to x; it does not say which. Otherwise it is no. [P4]
2. One good player, the Red Herring, registers as a Demon to x whenever chosen. [outside: registration]
3. The Red Herring is the same player for as long as the ability lasts: the mark has no expiry. [A7, A13; outside: registration]
4. The Red Herring is chosen by the Storyteller at the Fortune Teller's place on the first night, or as a later Fortune Teller is made, from the good players, the holder included. [E6, A13, R66; outside: storyteller, alignment]
5. The holder is not told who the Red Herring is: no `Tell` carries it. [experiential]
6. The domain of the ask is any two players, alive or dead, the holder included. [experiential]
7. A dead Demon chosen gives yes: `character(p)` is not changed by death. [theory 2.1, E3]
8. If the holder chooses themself and the Red Herring, the answer is yes. [P4; outside: registration]
9. A Fortune Teller who functions when made and not at her place (poisoned on the first night) has her Red Herring marked all the same, and it is that player who registers as a Demon to her once she functions. [A13, R64]
10. A Fortune Teller who does not function when made (a poisoned player the Pit-Hag makes one) has no Red Herring, then or once healthy. [A13, R64]

## Outside the theory

- **registration**: a good player registering as a Demon to one instance only.
- **alignment**: that the Red Herring is a good player. The almanac does not say what happens if that player later turns evil.
- **storyteller**: the choice of Red Herring. The almanac places it while preparing the first night; it does not say what a Fortune Teller created later, or drunk at that moment, gets. Ruled (R64, R66): items 9 and 10.
