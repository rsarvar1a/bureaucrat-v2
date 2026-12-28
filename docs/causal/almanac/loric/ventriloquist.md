---
id: ventriloquist
name: Ventriloquist
type: loric
ability: "If a nominated player is mad, during their nomination, that they are a character they have not been mad as before, and they are executed today, the Storyteller may choose that they do not die."
flags: [standing, public]
outside: [fabled, madness, voting, protection, storyteller, public, win]
---

# Ventriloquist

## Official ability

> If a player is mad as a fresh character during their nomination, they might not die if executed today.

## Formal ability

> If a nominated player is mad, during their nomination, that they are a character they have not been mad as before, and they are executed today, the Storyteller may choose that they do not die.

- **"a character they have not been mad as before"**: "a fresh character", as the almanac defines it.
- **"during their nomination"**: the almanac: the madness must be shown while they are nominated.
- **"the Storyteller may choose"**: "might not die": the Storyteller judges the madness and may still let them die.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- `madAs(p)`: the set of characters p has been mad as (a monotone record; the theory has no madness).
- On a qualifying nomination of p: `field ventriloquistMad(p) [x, dusk]`. On the execution of a marked p: at the Storyteller's choice, the death does not happen.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onNomination` of p, before the vote ends | None in private. | If p is mad as a character not in `madAs(p)` and becomes about to die: p is marked until dusk. |
| `onExecution` of a marked p | `Tell(all, "p is executed")` and, if so chosen, `Tell(all, "p does not die")`. | The Storyteller may choose that p does not die. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Everything is public: all players are told that the player is executed and, where it happens, that they do not die. The player is not told whether surviving was due to the Ventriloquist.

## Almanac

1. Being mad as a fresh character is being mad that you are a character different from any you have been mad as before. [outside: madness]
2. It counts only if the player is mad as the fresh character during the time they are nominated. [outside: madness, voting]
3. The player's real character does not matter: fake then real, real then fake, or two fakes all qualify. [outside: madness]
4. A player who does not die learns it after the execution happens, and does not learn whether the Ventriloquist was the cause. [outside: public, protection]
5. The Storyteller judges the madness and may let the player die even if it was convincing. [E6; outside: storyteller, madness]
6. It may protect the Demon, but the Storyteller will not use it for the Demon if that means evil wins. [outside: storyteller, win]
7. The protection holds only on the day of the fresh madness. [expiry at dusk; outside: protection]
8. The player is marked when, during the nomination and before the vote is completed, they are mad as the fresh character and become about to die. If the marked player is executed, the Storyteller declares the execution and may declare that they do not die. [outside: voting, protection]
9. Example: a Gambler mad as the Gambler on the first day is mad as the Hatter when nominated, is executed and does not die. [outside: madness, protection]
10. Example: a Professor who has claimed the Empath all game claims the Huntsman when nominated, is executed and does not die. [outside: madness, protection]
11. Example: a player silent for three days is mad as the Knight when nominated and dies when executed, "because he was not mad as a fresh character": a first claim is not fresh. [outside: madness]

## Outside the theory

- **fabled**: a Storyteller-held rule on whoever is nominated.
- **madness**: being mad as a character, a record of past madness, and the Storyteller judging it.
- **voting**: nomination, about to die, execution.
- **protection**: an execution that does not kill.
- **storyteller**: whether the player survives.
- **public**: what is declared after the execution.
- **win**: not protecting the Demon into an evil win.
