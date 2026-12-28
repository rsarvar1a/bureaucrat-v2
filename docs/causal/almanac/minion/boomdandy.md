---
id: boomdandy
name: Boomdandy
type: minion
ability: "When you are executed, the Storyteller chooses players to die until 3 are alive. Then, after a 10 to 1 countdown in which every player points at a player, the player most pointed at dies; on a tie nobody does."
flags: []
outside: [death, voting, public, protection, storyteller, win, jinx]
---

# Boomdandy

## Official ability

> If you are executed, all but 3 players die. After a 10 to 1 countdown, the player with the most players pointing at them, dies.

## Formal ability

> When you are executed, the Storyteller chooses players to die until 3 are alive. Then, after a 10 to 1 countdown in which every player points at a player, the player most pointed at dies; on a tie nobody does.

- **"When you are executed"**: execution is the trigger, whether or not the Boomdandy dies of it.
- **"the Storyteller chooses players to die until 3 are alive"**: "all but 3 players die", with who chooses.
- **"on a tie nobody does"**: the almanac's ruling.

## Instance

- Flags: none.
- On the holder's execution: the Storyteller chooses players q, one at a time: `Die(q)`, until 3 are alive. Then the countdown; then `Die(r)` for the player r most pointed at.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` of the holder | None to the holder alone: everything is public. | The Storyteller's deaths until 3 are alive; no more nominations today; the countdown; `Die(r)`. |

## Experiential

Never woken, asked or told anything privately.

## Almanac

1. If the Boomdandy is executed, the Storyteller kills other players one at a time until three are alive. [outside: death, storyteller]
2. The Demon is one of the three, or the game would be over. [outside: win]
3. There is no more nominating or executing that day. The Storyteller counts down from ten, every player points at a player, and the fingers on each player are counted. [outside: voting, public]
4. On a tie nobody dies and the day ends. [outside: voting]
5. Dead players may point, with or without a vote token. [outside: voting]
6. A player may change whom they point at until the countdown ends. [outside: public]
7. Only an execution sets it off; a death by other means does not. An executed Boomdandy who does not die still sets it off. [the occasion is `onExecution`, not `onDeath`; outside: death, voting]
8. Where a player cannot die, the Storyteller may rule that four remain alive. [outside: protection, storyteller]
9. The player most pointed at dies, which ends the game with two alive. [outside: death, win]

## Outside the theory

- **death**: mass death chosen by the Storyteller; the pointed-at player dying.
- **voting**: execution as the trigger; the day's nominations ending; pointing as a vote that the dead share.
- **public**: the countdown.
- **protection**: players who cannot die.
- **storyteller**: who survives.
- **win**: why the Demon survives, and the game ending.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Plague Doctor: If the Storyteller would gain the Boomdandy ability, a player becomes the Boomdandy. [outside: jinx]
