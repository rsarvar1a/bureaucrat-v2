---
id: harpy
name: Harpy
type: minion
ability: "Each night, choose a 1st and a 2nd player; the 1st is told. Until you next choose, the 1st player is mad that the 2nd is evil: if they are not, the Storyteller chooses whether the 1st, the 2nd or both die."
flags: []
outside: [madness, death, storyteller]
---

# Harpy

## Official ability

> Each night, choose 2 players: tomorrow, the 1st player is mad that the 2nd is evil, or one or both might die.

## Formal ability

> Each night, choose a 1st and a 2nd player; the 1st is told. Until you next choose, the 1st player is mad that the 2nd is evil: if they are not, the Storyteller chooses whether the 1st, the 2nd or both die.

- **"a 1st and a 2nd player"**: the two are chosen in order, one at a time.
- **"the 1st is told"**: the night reminder wakes the first player and shows them who chose them and whom they are to accuse.
- **"Until you next choose"**: the almanac's reading of "tomorrow".
- **"the Storyteller chooses whether"**: "might die" is the Storyteller's choice, of whether and of which.

## Instance

- Flags: none.
- On the choice of p1 then p2: `field mad(p1, "p2 is evil") [x, next choice]`.
- While that field is in force and p1 is not mad as required: the Storyteller may `Die(p1)`, `Die(p2)` or both, in the order they choose.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player, then a second; `Choose` p1, p2. | `field mad(p1, "p2 is evil") [x, next choice]`; `Wake(p1)`; `Tell(p1, "the Harpy selected you", p2)`. |

## Experiential

Each night: woken, asked for one player and then another, answers any two players at the table, dead players included. Told nothing.

The telling goes to the first player, not the holder, so it is effect. The almanac does not say whether a droisoned Harpy's first player is woken.

## Almanac

1. The Harpy chooses one player and then another, not two at once: the order decides who is mad about whom. [form of the `Ask`]
2. A chosen player is affected until the Harpy acts on the following night. [A7 expiry]
3. If the Storyteller decides to kill, they may kill either player or both. [outside: storyteller, death]
4. A dead player may be chosen; then only the living one can die. [domain of the `Ask`; outside: death]
5. The order of the deaths is the Storyteller's choice. [E6; outside: storyteller]
6. The first player is woken, shown that the Harpy selected them, and shown the second player. (How to Run says "the player marked Mad" here; the night reminder says the second player, which is what the ability needs.) [effect; `Tell` to a player other than the holder]
7. The deaths are open only on the next day and only if the first player is not mad that the second is evil; whether they are mad is the Storyteller's judgement of their effort. [outside: madness, storyteller]

## Outside the theory

- **madness**: being mad that a player is evil, and what breaks it.
- **death**: deaths chosen by the Storyteller by day.
- **storyteller**: whether to kill, whom, and in what order.
