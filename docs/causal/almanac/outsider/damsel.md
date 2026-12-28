---
id: damsel
name: Damsel
type: outsider
ability: "Each Minion is told that a Damsel is in play. The Minions have 1 guess between them for the whole game: when a Minion publicly guesses that a player is the Damsel, if it is you, your team loses."
flags: [standing]
outside: [win, public, night-order, other]
---

# Damsel

## Official ability

> All Minions know a Damsel is in play. If a Minion publicly guesses you (once), your team loses.

## Formal ability

> Each Minion is told that a Damsel is in play. The Minions have 1 guess between them for the whole game: when a Minion publicly guesses that a player is the Damsel, if it is you, your team loses.

- **"is told"**: "know" is a `Tell` to each Minion.
- **"1 guess between them for the whole game"**: "(once)" is one guess for all Minions together, right or wrong.
- **"when a Minion publicly guesses"**: the trigger is another player's public act.

## Instance

- Flags: `standing`.
- `guessUsed(x)`: a monotone record, set by the first public guess by a Minion.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | For each Minion m: `Wake(m)`; `Tell(m, "a Damsel is in play")`. | None. |
| `standing`, at a public guess of q by a Minion, while not `guessUsed(x)` | `guessUsed(x)`. | If q = holder(x): the game ends and the team of holder(x) loses. |

## Experiential

The holder is shown nothing. Each Minion: woken with the other Minion information on the first night (or when a Damsel appears) and shown the Damsel token; the content is fixed. The almanac does not say what a droisoned Damsel changes; by P1 the Minions are still shown the token, and by P3 a correct guess would not end the game.

## Almanac

1. The Minions are shown the Damsel token with their first-night information, or as soon as that has not yet been done. [P1, E2; outside: night-order]
2. If a Minion guesses the Damsel correctly and publicly, the game ends and evil wins. [outside: win, public]
3. The Minions have one guess in all: after a wrong guess, later guesses by that Minion or any other do not count. [E1]
4. A Demon who pretends to be a Minion guessing has not guessed; the Minions' guess remains. [outside: public]
5. A guess may be made at any time. [outside: public]
6. A dead Damsel cannot be guessed: the ability is lost with death. [A4, A6]
7. If a Huntsman chooses the Damsel, the Damsel becomes a not-in-play Townsfolk, is told which, and has that ability from then on; they are no longer the Damsel. [E5]
8. After a wrong guess by one Minion, a right guess by another does nothing. [E1]

## Outside the theory

- **win**: a team losing.
- **public**: a public guess, and who is taken to have made it.
- **night-order**: the Minion information step.
- **other**: an ability used up by other players' acts, not its holder's.

## Jinxes

- Pit-Hag: if a Pit-Hag creates a Damsel, the Storyteller chooses which player it is. [outside: jinx]
- Spy: if the Spy is or has been in play, the Damsel is poisoned. [outside: jinx]
- Widow: if the Widow is or has been in play, the Damsel is poisoned. [outside: jinx]
