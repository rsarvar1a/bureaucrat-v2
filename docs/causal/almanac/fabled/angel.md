---
id: angel
name: Angel
type: fabled
ability: "The Storyteller publicly names one or more protected players. When a protected player dies, the Storyteller chooses the player most responsible for the death, and something bad might happen to them: the Storyteller chooses whether, what, and for how long."
flags: [standing, public]
outside: [fabled, storyteller, public, death, voting, madness, night-order]
---

# Angel

## Official ability

> Something bad might happen to whoever is most responsible for the death of a new player.

## Formal ability

> The Storyteller publicly names one or more protected players. When a protected player dies, the Storyteller chooses the player most responsible for the death, and something bad might happen to them: the Storyteller chooses whether, what, and for how long.

- **"publicly names … protected players"**: the official text says "a new player"; the almanac has the Storyteller declare which players are protected, and that is what the ability reads.
- **"When a protected player dies"**: a change with an occasion: the death of a marked player, not of the holder.
- **"the Storyteller chooses … whether, what, and for how long"**: "might" and "something bad" are both the Storyteller's choices (E6), and every penalty needs an end.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- On declaration, for each named p: `field angelProtected(p) [x, none]` (a mark; it does not stop a death).
- On the death of a marked p, at the Storyteller's choice, for a chosen q: one of `Die(q)`, `field droison(q) [x, chosen expiry]`, `field cannotVote(q) [x, dusk]`, `field mad(q, …) [x, chosen expiry]`, another penalty, or nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | `Tell(all, "the Angel is in play; these players are protected")`. | `field angelProtected(p) [x, none]` for each named p. |
| death of a marked p | None to any one player. | The Storyteller chooses q, the player most responsible, and chooses a penalty for q or none. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. No player is woken, asked or told anything in private. All players are told, in public, which players are protected. A penalty is not announced by rule; the punished player learns of it only as far as the penalty itself shows.

## Almanac

1. All players are told which players are protected, and are not told those players' characters or alignments. [outside: public]
2. A player is protected only if they consent, asked before the game begins. [outside: fabled]
3. When a protected player dies, the penalty falls on the single player most responsible, whom the Storyteller chooses: the Demon if the Demon killed them, probably the nominator if they were executed. [E6; outside: storyteller, death]
4. The penalty is the Storyteller's choice and may be nothing. Recommended: the player dies, has no ability for a day, or may not vote for a day; poisoning and madness are also named. A poisoning is `field droison(q) [x, expiry]` and suspends q's abilities like any other. [A5, A8; outside: storyteller, death, voting, madness]
5. The Storyteller may mark the player and decide the penalty later. [E6; outside: storyteller]
6. The Storyteller may remove the Angel at any time, saying so in public, and is advised to on the final day. After removal x is gone and a protected player's death brings no penalty. [A2, A3, P1; outside: fabled]
7. Example: the Demon kills protected Sarah; the penalty chosen is that the Demon does not attack the next night. [outside: storyteller, night-order]
8. Example: a protected player may be of any character, the Demon included; with the Angel removed on the final day they are executed without penalty. [A3; outside: fabled]

## Outside the theory

- **fabled**: a Storyteller-held ability put in play and removed by declaration; consent of the players it names.
- **storyteller**: who is most responsible, whether there is a penalty, and what it is.
- **public**: the declaration of who is protected.
- **death**: who caused a death; death as a penalty.
- **voting**: "may not vote for a day".
- **madness**: madness as a penalty.
- **night-order**: "cannot attack next night" as a penalty.
