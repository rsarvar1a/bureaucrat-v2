---
id: devilsadvocate
name: Devil's Advocate
type: minion
ability: "Each night, choose an alive player other than the one you chose last night: until the next dusk, if they are executed, they do not die from it."
flags: []
outside: [protection, death, voting, registration, public, travellers]
---

# Devil's Advocate

## Official ability

> Each night, choose a living player (different to last night): if executed tomorrow, they don't die.

## Formal ability

> Each night, choose an alive player other than the one you chose last night: until the next dusk, if they are executed, they do not die from it.

- **"an alive player other than the one you chose last night"**: the limits on the choice, as the domain of the ask.
- **"until the next dusk"**: "tomorrow" as an expiry.
- **"do not die from it"**: the execution still happens and counts. Only its death is stopped; another ability may still kill the player.

## Instance

- Flags: none.
- On the choice of p: `field survivesExecution(p) [x, next dusk]`. The almanac does not say whether the protection needs the Devil's Advocate to stay alive and sober; sourcing the field to x is the theory's default (A7, A9), not a ruling.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p. | `field survivesExecution(p) [x, next dusk]`. |

## Experiential

Each night: woken, asked for a player, answers any player who shows as alive, themself included, except the player they answered the night before. Told nothing. A droisoned Devil's Advocate chooses under the same limits and nobody is protected (P1, P3).

## Almanac

1. If the chosen player is executed the next day, the execution succeeds and the player remains alive. [outside: protection, voting]
2. The same player cannot be chosen two nights running, whether or not they were saved that day. [domain of the `Ask`]
3. A player who registers as dead (a Zombuul) cannot be chosen. [outside: registration]
4. The Devil's Advocate may choose themself. [domain of the `Ask`]
5. The Storyteller declares that the player was executed and remains alive, and does not say why. [outside: public]
6. A protected Zombuul who is executed is not marked as having died; a later, unprotected execution is its first. [outside: protection, death]
7. The protection stops only the death by execution: an ability that kills the executed player (the Tinker's) still does. [outside: death]
8. An execution forced to succeed (the Judge's) succeeds, and the protected player still remains alive. [outside: travellers, protection]

## Outside the theory

- **protection**: surviving an execution.
- **death**: an execution without a death; deaths from other causes on the same player.
- **voting**: that the execution succeeds and counts.
- **registration**: a Zombuul registering as dead.
- **public**: what the Storyteller announces.
- **travellers**: the Judge.
