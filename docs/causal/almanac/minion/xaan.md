---
id: xaan
name: Xaan
type: minion
ability: "On night X, each Townsfolk is poisoned until dusk, while this ability functions. X is the number of Outsiders in play at setup, which the Storyteller chooses. [X Outsiders]"
flags: [setup, standing]
outside: [setup, storyteller, night-order]
---

# Xaan

## Official ability

> On night X, all Townsfolk are poisoned until dusk. [X Outsiders]

## Formal ability

> On night X, each Townsfolk is poisoned until dusk, while this ability functions. X is the number of Outsiders in play at setup, which the Storyteller chooses. [X Outsiders]

- **"until dusk, while this ability functions"**: one night and the day after it, as a field with this ability as its source; the Xaan must be alive for it.
- **"X is the number of Outsiders in play at setup"**: fixed when the game begins. Later changes to the number of Outsiders do not move it.
- **"which the Storyteller chooses"**: the Xaan sets the Outsider count to any number, overriding other setup changes to it.

## Instance

- Flags: `setup`, `standing`.
- X: an attribute of x, fixed at setup.
- At the start of night X, for every Townsfolk q: `field droison(q) [x, dusk]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` X | None: the Xaan is not woken. | For every Townsfolk q: `field droison(q) [x, dusk]`. |

## Experiential

None. The Xaan is never woken, asked or told anything, working or not.

## Almanac

1. All Townsfolk are poisoned for one night and the day after it, on the night whose number is the number of Outsiders in play. [A7 expiry at dusk]
2. Any number of Outsiders may be in play, usually 1 to 4, the usual number or another. This overrides other characters that add or remove Outsiders. [outside: setup, storyteller]
3. X is the number of Outsiders at setup: if the number changes during the game, the night does not. [fixed at creation, theory 2.2; outside: setup]
4. The Xaan must be alive to poison. [A4, A6, P3]
5. With no Outsiders at setup the Xaan never poisons: there is no night 0. [definition of the occasion]
6. While poisoned this way a Townsfolk's ability does nothing and what it tells may be false. [A5, A6, P3, P4]

## Outside the theory

- **setup**: the Outsider count, and that it overrides other setup changes.
- **storyteller**: the choice of X.
- **night-order**: numbered nights; the theory has `night(x,n)` but no clock that counts for an ability that is never called.
