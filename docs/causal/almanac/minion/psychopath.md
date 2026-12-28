---
id: psychopath
name: Psychopath
type: minion
ability: "Each day, before nominations open, you may publicly choose a player: they die. When you are executed, you play roshambo with your nominator and die only if you lose it."
flags: [public]
outside: [public, death, protection, voting, other, jinx]
---

# Psychopath

## Official ability

> Each day, before nominations, you may publicly choose a player: they die. If executed, you only die if you lose roshambo.

## Formal ability

> Each day, before nominations open, you may publicly choose a player: they die. When you are executed, you play roshambo with your nominator and die only if you lose it.

- **"before nominations open"**: before the Storyteller calls for nominations. One use a day.
- **"When you are executed … die only if you lose it"**: the roshambo is played at the execution, against whoever nominated; a draw is not a loss.

## Instance

- Flags: `public`.
- On the public choice of p: `Die(p)`.
- On the holder's execution: `Roshambo(holder(x), nominator)`; the holder dies from the execution only if they lose.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, before nominations, once a day | The holder declares that they are the Psychopath and names p, publicly, or does not. | `Die(p)`. |
| `onExecution` of the holder | Roshambo with the nominator, or with the Storyteller after a self-nomination. | The holder dies only if they lose. |

## Experiential

Never woken. Each day before nominations: may name any player aloud. When executed: plays one round of roshambo, the outcomes being win, draw and lose.

Both effects are public. A droisoned Psychopath names a player and nobody dies (P1, P3), and everyone sees it, the holder included. The almanac does not say what a droisoned Psychopath's roshambo decides.

## Almanac

1. By day, if the Psychopath declares themself and publicly chooses a player, that player dies. Once a day, and only before the Storyteller has called for nominations. [outside: public, death]
2. The Psychopath need not use the ability. [domain of the choice includes not choosing]
3. The Psychopath can be nominated and voted on as usual. If executed, they play roshambo with their nominator and die only if the nominator wins; a draw or a Psychopath win leaves them alive. [outside: voting, protection, other]
4. The execution is the day's one execution whether or not the Psychopath dies, and the day ends. [outside: voting]
5. A Psychopath who dies in any other way plays no roshambo. [outside: death]
6. After a self-nomination the roshambo is played with the Storyteller. [outside: other]
7. A choice that kills nobody (a protected player) is still the day's use. [P1: `Met`; outside: protection]

## Outside the theory

- **public**: a choice made aloud by day, whose result everyone sees.
- **death**: killing by day.
- **protection**: a death that is prevented; surviving an execution.
- **voting**: execution, the nominator, one execution a day.
- **other**: roshambo: a game between two players whose result decides an effect.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Lil' Monsta: If the Psychopath is babysitting Lil' Monsta, they die when executed. [outside: jinx]
