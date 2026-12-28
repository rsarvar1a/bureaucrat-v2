---
id: alsaahir
name: Alsaahir
type: townsfolk
ability: "Each day, you may publicly guess, once, which players are Minions and which are Demons. If the guess is right about every Minion and every Demon, alive or dead, good wins."
flags: [public]
outside: [public, win, alignment, travellers, storyteller, other, jinx]
---

# Alsaahir

## Official ability

> Each day, if you publicly guess which players are Minion(s) and which are Demon(s), good wins.

## Formal ability

> Each day, you may publicly guess, once, which players are Minions and which are Demons. If the guess is right about every Minion and every Demon, alive or dead, good wins.

- **"you may … once"**: one guess a day, and none is required.
- **"which players are Minions and which are Demons"**: by character type; the characters themselves need not be named.
- **"every Minion and every Demon, alive or dead"**: all of them must be guessed, dead Demons included.

## Instance

- Flags: `public`.
- On a guess (D, M), sets of players: if D is exactly the players who are Demons and M exactly the players who are Minions and not Demons, `Win(good)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, at most once, when the holder declares | The holder declares publicly and names the Demon player(s) and the Minion player(s); the Storyteller declares that good wins, or that nothing happens. | If the guess is right: `Win(good)`. |

## Experiential

Each day: may declare and name players as Demon(s) and Minion(s), once. The town hears that good wins, or that nothing happens. A droisoned Alsaahir guesses in the same way and nothing happens, right or wrong (P3).

## Almanac

1. The guess is public and by day; no guess is required on any day. [P1; outside: public]
2. A player who is not the Alsaahir may make a guess; the Storyteller treats it as one and nothing happens. [outside: public]
3. If every Demon player is guessed as a Demon and every Minion player as a Minion, the game ends at once and good wins. [outside: win]
4. The guess is by type: the Minion and Demon characters need not be named. [definition of the guess]
5. With several Demons, all must be guessed, dead ones included. [theory 2.1, E3]
6. A player who is both a Minion and a Demon (Legion) must be guessed as a Demon. [outside: other]
7. One guess per day: after a guess the day's occasion is met. [P1]
8. Minions and Demons must be guessed even if they are good; evil Travellers need not be. [outside: alignment, travellers]
9. The guess is tested against the characters at the time of the guess, not at the start of the game. [P2]
10. A wrong guess does nothing. [P3]
11. A right guess by a droisoned Alsaahir does nothing; they may guess again on a later day. [P3, P1]
12. The Storyteller may limit Alsaahir guesses to three players per day. [outside: storyteller]

## Outside the theory

- **public**: the public guess, and the Storyteller treating a bluffer's guess the same way.
- **win**: good winning by the guess.
- **alignment**: that type, not alignment, is what is guessed.
- **travellers**: Travellers are left out of the guess.
- **storyteller**: the optional limit on guesses per day.
- **other**: a character that is of two types at once (Legion).
- **jinx**: Vizier.

## Jinxes

- Vizier: the Storyteller does not declare that the Vizier is in play. [outside: jinx]
