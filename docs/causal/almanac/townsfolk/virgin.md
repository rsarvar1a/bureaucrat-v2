---
id: virgin
name: Virgin
type: townsfolk
ability: "The 1st time you are nominated, if the nominator is a Townsfolk, they are executed immediately. Whether or not they are, and whether or not this ability was functioning, it is then used up."
flags: [public]
outside: [voting, death]
---

# Virgin

## Official ability

> The 1st time you are nominated, if the nominator is a Townsfolk, they are executed immediately.

## Formal ability

> The 1st time you are nominated, if the nominator is a Townsfolk, they are executed immediately. Whether or not they are, and whether or not this ability was functioning, it is then used up.

- **"it is then used up"**: the occasion happens once, whatever came of it.
- **"whether or not this ability was functioning"**: a droisoned Virgin's first nomination uses the ability and executes nobody.

## Instance

- Flags: `public`.
- Creates nothing. Causes one execution.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onNomination` (the first valid nomination of the holder) | None addressed to the holder. | If the nominator is a Townsfolk: the nominator is executed at once, and the day's nominations end. |

## Experiential

Nothing is addressed to the holder. What follows the nomination is public: the nominator is executed, or the vote goes on. A droisoned Virgin sees the vote go on.

## Almanac

1. If a Townsfolk nominates the Virgin, that Townsfolk is executed at once; there is one execution per day, so nominations end, even if another player was about to die. [outside: voting]
2. If an Outsider, Minion or Demon nominates the Virgin, nothing happens and the vote goes on. [definition of the condition; outside: voting]
3. After the first nomination the ability is used, even if the nominator was not executed, and even if the Virgin was droisoned. [P1, E1, R10]
4. The executed nominator dies. [outside: death]
5. A Drunk who thinks they are a Townsfolk is an Outsider and is not executed. [theory 2.1: the condition reads the token]
6. A dead player cannot nominate: such a nomination does not count, the occasion does not come up and the ability is not used. [outside: voting]
7. "At once" closes nominations at once. The execution itself falls at the boundary of the day, after whatever else the nomination set off: a nominator killed by a Witch's curse is executed dead, and nobody died by execution. [D4a, L38; Proposition 38]

## Outside the theory

- **voting**: nomination, immediate execution, one execution a day, who may nominate.
- **death**: that the executed player dies.
