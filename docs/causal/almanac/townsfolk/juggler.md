---
id: juggler
name: Juggler
type: townsfolk
ability: "On your 1st day as the Juggler, publicly make up to 5 guesses, each naming one player and one character. That night, you are told how many guesses were correct when you made them: a number from 0 to the number of guesses."
flags: [public]
outside: [public, night-order]
---

# Juggler

## Official ability

> On your 1st day, publicly guess up to 5 players' characters. That night, you learn how many you got correct.

## Formal ability

> On your 1st day as the Juggler, publicly make up to 5 guesses, each naming one player and one character. That night, you are told how many guesses were correct when you made them: a number from 0 to the number of guesses.

- **"1st day as the Juggler"**: the first day of this instance, so a Juggler made mid-game guesses on the day after.
- **"up to 5 guesses, each naming one player and one character"**: none to five; players and characters may repeat across guesses.
- **"you are told … a number from 0 to the number of guesses"**: the domain of the telling. The official text gives only the maximum of 5.
- **"correct when you made them"**: each guess is marked as it is made; the night's number is the count of marks.

## Instance

- Flags: `public`.
- Creates nothing. Each guess (p, c) is recorded as correct iff `registersAs(p, c)` at the tick it is made.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day` (the first day of x) | The holder declares the ability in public and makes 0 to 5 guesses (p, c). | None. Each guess is recorded correct or not, whether or not x is functional. |
| `night` (the night after that day) | `Wake`; `Tell` n. | None. Truth (P4): n is the number of guesses recorded correct. |

## Experiential

On their first day: may make up to five public guesses, each any player at the table and any character. That night: woken, shown a number of fingers from 0 to the number of guesses made. A droisoned holder is woken and shown a number in that range that need not be true.

## Almanac

1. Guesses are made on the first day only, and the number is told that night. [definition of the occasions]
2. A Juggler who is dead when the night occasion comes up is not woken or told. [A4, A6, P1]
3. The guesses are public: every player hears them. [outside: public]
4. The holder may make no guess or up to five, and the players and characters named may repeat. [definition of the domain]
5. A Juggler droisoned when guessing and functional at night is told the true number: truth is judged at the night occasion. [P2, P4]
6. The number counts the guesses that were correct when made. [P4, with content about an earlier tick; outside: night-order]
7. A Juggler created mid-game has a fresh instance, whose first day is the next day. [E5]

## Outside the theory

- **public**: guesses made in front of the town.
- **night-order**: when "that night" the Juggler is called.

## Jinxes

- Cannibal: if the Juggler guesses on their first day and dies by execution, that night the living Cannibal is told how many guesses were correct. [outside: jinx]
