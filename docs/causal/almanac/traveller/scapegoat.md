---
id: scapegoat
name: Scapegoat
type: traveller
ability: "When a player who registers as your alignment would be executed, the Storyteller may choose that you are executed instead: you die and they do not. This counts as the day's execution."
flags: []
outside: [death, alignment, registration, storyteller, voting, travellers, win]
---

# Scapegoat

## Official ability

> If a player of your alignment is executed, you might be executed instead.

## Formal ability

> When a player who registers as your alignment would be executed, the Storyteller may choose that you are executed instead: you die and they do not. This counts as the day's execution.

- **"registers as your alignment"**: the almanac's Spy example: a player registering as good counts as a good Scapegoat's ally.
- **"would be executed … instead"**: a replacement: the other player is not executed at all.
- **"the Storyteller may choose"**: "might" is the Storyteller's choice, each time.
- **"This counts as the day's execution"**: no more nominations follow.

## Instance

- Flags: none.
- Creates no instance and no field. On the Storyteller's choice: `Execute(holder(x))` in place of `Execute(q)`; `Die(holder(x))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` (of another player q who registers as the holder's alignment) | None addressed to holder(x). | The Storyteller may choose: q is not executed; holder(x) is executed and dies. |

## Experiential

Never woken and told nothing in private. The replacement is announced as an execution. The almanac does not rule on a droisoned Scapegoat; the theory gives no replacement then (P3).

## Almanac

1. An evil Scapegoat may die in place of an evil player, a good Scapegoat in place of a good player; whether it happens on a given execution is the Storyteller's choice. [E6; outside: storyteller, alignment]
2. It applies only to an execution, never to a death by other means. [outside: death]
3. The Scapegoat's death is an execution, so no more nominations occur that day. [outside: voting]
4. The Scapegoat, a Traveller, is executed and dies. [outside: travellers, death]
5. The players are not told the Scapegoat's alignment when it dies. [no event tells it; theory 8]
6. The record of the day is that a Scapegoat was executed: an Undertaker is told so that night. [outside: voting]
7. A player who registers as the Scapegoat's alignment counts: a good Scapegoat may die in place of a Spy registering as good. [outside: registration]
8. Advice, not a rule: the Storyteller should use an evil Scapegoat to stop evil losing the game, and should use the ability before the final day. [outside: storyteller, win]

## Outside the theory

- **death**: an execution replaced by another, and the death it causes.
- **alignment**: the holder's alignment and the executed player's.
- **registration**: alignment read by registration.
- **storyteller**: whether the replacement happens.
- **voting**: the execution as the day's one execution, and the record of who was executed.
- **travellers**: a Traveller executed.
- **win**: the advice about an evil Scapegoat.
