---
id: bountyhunter
name: Bounty Hunter
type: townsfolk
ability: "On your first night, you are told 1 evil player. Each later night, if the player you were last told has died, you are told another evil player, one you have not been told before. [At setup, the Storyteller makes 1 Townsfolk evil.]"
flags: [setup]
outside: [setup, alignment, night-order, storyteller, jinx]
---

# Bounty Hunter

## Official ability

> You start knowing 1 evil player. If the player you know dies, you learn another evil player tonight. [1 Townsfolk is evil]

## Formal ability

> On your first night, you are told 1 evil player. Each later night, if the player you were last told has died, you are told another evil player, one you have not been told before. [At setup, the Storyteller makes 1 Townsfolk evil.]

- **"On your first night"**: "start knowing" is one telling.
- **"the player you were last told"**: the trigger reads the last telling, true or false, as the almanac rules for a droisoned Bounty Hunter.
- **"Each later night, if … has died"**: "tonight": the new telling is a night occasion, judged that night.
- **"one you have not been told before"**: the same evil player is never told twice.
- **"the Storyteller makes 1 Townsfolk evil"**: who chooses, and when.

## Instance

- Flags: `setup`. Compound (A13): one delegate, made if x functions when it is made.
- The delegate, at each call where a player is told: `field mark(p, known)` on the player told, evil or not, in place of the one before.
- At setup: the Storyteller chooses a Townsfolk player q; `field alignment(q, evil) [none, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | None. | The Storyteller chooses a Townsfolk player; they are evil. |
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` a player p. | None. Truth (P4): p is evil. |
| `nightAfterFirst`, if the player marked has died | `Wake`; `Tell` a player p. | None. Truth (P4): p is evil and was not told before. |
| the delegate's, at either call | The Storyteller names the player told. | `field mark(p, known)`, the one before ended. Whether or not x functions there. |

## Experiential

On the first night it has the ability: woken, pointed to one player at the table. On a later night, only if the player last pointed to has died since: woken, pointed to one player at the table. The condition for waking reads what was shown, true or not, and deaths, which are public.

## Almanac

1. Told one evil player at the start; when that player dies, told another, on the night of the day or night they died. [P4; outside: night-order]
2. The telling is given when the Bounty Hunter is called during the first night, or during the night the Bounty Hunter is created if that is later. [S4; outside: night-order]
3. The content is a player; no character is told. [P4]
4. A Bounty Hunter who is not functional when due a new player may be shown a good player. [P4]
5. When a player shown that way dies, the Bounty Hunter is told a new player that night: the mark is on the player told, whatever the truth of the telling. [A13, R65]
5a. A Bounty Hunter who did not function when made has nobody marked: no death has another player told, sober or not. [A13, R64]
6. The same evil player is not told twice. [theory 2.3, P4]
7. If the Bounty Hunter is in the game at setup, one Townsfolk is evil; the Bounty Hunter may be told that Townsfolk. [outside: setup, alignment]
8. A Drunk who thinks they are the Bounty Hunter adds no evil Townsfolk, since the Bounty Hunter is not in play, and may be shown good players, a new one when each dies. [P4; outside: setup]
9. Which evil player, and which Townsfolk is evil, are the Storyteller's choices. [E6; outside: storyteller]

## Outside the theory

- **setup**: making a Townsfolk evil at setup, only when the token is really in the bag.
- **alignment**: evil; a Townsfolk that is evil.
- **night-order**: the first-night call; "tonight" for a death that day or earlier that night.
- **storyteller**: which evil player, which Townsfolk.
- **jinx**: the jinxes below.

## Jinxes

- Kazali: if the Kazali turns the Bounty Hunter into a Minion, an evil Townsfolk is not created. [outside: jinx]
- Philosopher: if the Philosopher gains the Bounty Hunter ability, a Townsfolk might turn evil. [outside: jinx]
