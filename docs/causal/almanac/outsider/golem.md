---
id: golem
name: Golem
type: outsider
ability: "You may nominate only once per game. When you do, if the nominee does not register as the Demon, they die at once, and the nomination goes on."
flags: [once, public]
outside: [death, voting, public, registration, storyteller]
---

# Golem

## Official ability

> You may only nominate once per game. When you do, if the nominee is not the Demon, they die.

## Formal ability

> You may nominate only once per game. When you do, if the nominee does not register as the Demon, they die at once, and the nomination goes on.

- **"does not register as the Demon"**: the almanac lets a Recluse nominee register as the Demon and live.
- **"at once, and the nomination goes on"**: the death comes before the vote, and the vote is still held.

## Instance

- Flags: `once`, `public`.
- On nominating q: `spent(x)`; if q does not register as the Demon, `Die(q)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onNomination`, by holder(x), until spent | The holder nominates q in public. `spent(x)`. | If q does not register as the Demon: `Die(q)`. |

## Experiential

Nothing private. In public: the nomination is taken and the vote is held, whether or not the nominee dies. A droisoned Golem's nominee does not die (P3) and the nomination is still used (L11); to the town this looks like having nominated the Demon.

## Almanac

1. When the Golem nominates a player who is not the Demon, that player dies at once and the nomination carries on to its vote. [outside: death, voting]
2. When the Golem nominates the Demon, nothing happens: the Storyteller does not confirm or deny that a Golem nominated, and holds the vote as normal; asked, they may say that nothing happens. [outside: public]
3. After one nomination, whether or not the nominee died, the Golem may not nominate again. [P1, L11]
4. Not nominating again is the Golem's duty, not the Storyteller's; doing it on purpose is cheating. [outside: voting]
5. If the Golem nominates again by accident, the Storyteller may accept the nomination or not, and should refuse it unless that would show a Golem is in play; a player bluffing as the Golem is treated the same. [outside: storyteller, voting]
6. A Recluse nominee whom the Storyteller has register as the Demon does not die; the vote is held, and the nomination is used. [L11; outside: registration]

## Outside the theory

- **death**: a kill by nomination.
- **voting**: nominations, and a limit the player keeps on their own.
- **public**: what the Storyteller says and does not say to the town.
- **registration**: the Recluse registering as the Demon.
- **storyteller**: whether a second nomination is accepted.
