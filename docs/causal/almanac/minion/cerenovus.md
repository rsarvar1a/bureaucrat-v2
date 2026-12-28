---
id: cerenovus
name: Cerenovus
type: minion
ability: "Each night, choose a player and a good character; the player is told. For the next day and the night after it, they are mad that they are this character: if they are not, the Storyteller chooses whether they are executed."
flags: []
outside: [madness, voting, death, storyteller, public, jinx]
---

# Cerenovus

## Official ability

> Each night, choose a player & a good character: they are “mad” they are this character tomorrow, or might be executed.

## Formal ability

> Each night, choose a player and a good character; the player is told. For the next day and the night after it, they are mad that they are this character: if they are not, the Storyteller chooses whether they are executed.

- **"the player is told"**: the night reminder wakes the target and shows them the Cerenovus and the character.
- **"For the next day and the night after it"**: the almanac lets the Storyteller act "during the next day or night".
- **"the Storyteller chooses whether"**: "might be executed".

## Instance

- Flags: none.
- On the choice of p and g: `field mad(p, "I am g") [x, end of the next night]`.
- While it is in force and p is not mad as required: the Storyteller may `Execute(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player and a good character; `Choose` p, g. | `field mad(p, "I am g") [x, end of the next night]`; `Wake(p)`; `Tell(p, "the Cerenovus selected you", g)`. |

## Experiential

Each night: woken, asked for a player and a character, answers any player at the table (dead players included) and any Townsfolk or Outsider on the script. Told nothing.

The telling goes to the target, so it is effect. The almanac does not say whether a droisoned Cerenovus's target is woken.

## Almanac

1. The character chosen is a Townsfolk or Outsider on the script. [domain of the `Ask`]
2. The mad player must make a real effort to convince the group that they are this character; a hint is not enough. They are never forced to speak, and the Storyteller judges by what they hear. [outside: madness]
3. "Might": the Storyteller may decline to execute, an evil player included. [outside: storyteller]
4. An execution by this ability is the day's one execution. If it happens before the normal one, the day ends. [outside: voting]
5. The target is woken and shown that the Cerenovus selected them, and the character. [effect; `Tell` to a player other than the holder]
6. The Storyteller may execute at any time in the next day or the night after it, declares it to the group, and the player dies. [outside: voting, death, public]
7. A dead player may be chosen and may be executed. [domain of the `Ask`; outside: voting]
8. A player who claims the character in public and lets on in private that they are mad has broken madness if the Storyteller hears it. [outside: madness]

## Outside the theory

- **madness**: being mad about being a character, and what breaks it.
- **voting**: an execution with no nomination, and the limit of one a day.
- **death**: death by that execution.
- **storyteller**: whether to execute.
- **public**: the declaration.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Goblin: The Cerenovus may choose to make a player mad that they are the Goblin. [outside: jinx]
