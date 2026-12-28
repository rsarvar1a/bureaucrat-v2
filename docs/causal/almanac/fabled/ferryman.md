---
id: ferryman
name: Ferryman
type: fabled
ability: "At the start of the final day, each dead player without a vote token regains one. The Storyteller chooses which day is the final day."
flags: [public]
outside: [fabled, voting, storyteller, win]
---

# Ferryman

## Official ability

> On the final day, all dead players regain their vote token.

## Formal ability

> At the start of the final day, each dead player without a vote token regains one. The Storyteller chooses which day is the final day.

- **"each dead player without a vote token"**: the almanac: a dead player who still has their token does not get a second.
- **"The Storyteller chooses which day"**: the almanac: the final day is the day the Storyteller thinks most likely to be the last.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `public`.
- At the start of the final day, for each dead p with no vote token: `hasVoteToken(p)` becomes true (token state the theory does not carry).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, once, at the start of the day the Storyteller names final | `Tell(all, "this is the final day")`; dead players' vote tokens are returned. | `hasVoteToken(p)` set for each dead p lacking one. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Nobody is woken, asked or told anything in private. All players are told in public that it is the final day and see the tokens returned.

## Almanac

1. Every dead player regains their vote token, whatever their alignment and whenever they spent it. [outside: voting]
2. A dead player who still has a vote token does not gain a second. [outside: voting]
3. The final day is the day the Storyteller judges most likely to be the last, the day on which evil wins if the Demon is not executed; usually the day with 3 players alive. [E6; outside: storyteller, win]
4. A vote token spent on the final day is not returned again: the occasion runs once. [P1; outside: voting]
5. The Storyteller may put the Ferryman in play during the game, even at the start of the final day. [outside: fabled]
6. Example: with three alive, the Storyteller declares the final day and two dead players who had spent their tokens regain them. [outside: voting]
7. Example: the Ferryman is added at the start of the final day and ten dead players regain tokens at once. [outside: fabled, voting]

## Outside the theory

- **fabled**: a Storyteller-held ability added mid-game.
- **voting**: vote tokens of the dead.
- **storyteller**: which day is the final day.
- **win**: what makes a day likely to be the last.
