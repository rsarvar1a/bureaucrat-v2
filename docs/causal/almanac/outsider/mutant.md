---
id: mutant
name: Mutant
type: outsider
ability: "While you are mad about being an Outsider, the Storyteller may choose to execute you, at any time, even at night."
flags: [standing]
outside: [madness, storyteller, death, voting]
---

# Mutant

## Official ability

> If you are “mad” about being an Outsider, you might be executed.

## Formal ability

> While you are mad about being an Outsider, the Storyteller may choose to execute you, at any time, even at night.

- **"While you are mad"**: a standing condition on the holder's conduct, with no occasion.
- **"the Storyteller may choose"**: "might" is the Storyteller's open choice.
- **"at any time, even at night"**: the almanac's ruling on when.

## Instance

- Flags: `standing`.
- While `mad(holder(x), "I am an Outsider")`: the Storyteller may choose `Execute(holder(x))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | While the holder is mad about being an Outsider, the Storyteller may choose `Execute(holder(x))`. |

## Experiential

Nothing: never woken, asked or told. A droisoned Mutant is shown the same nothing; by P3 the ability cannot then execute them, and they cannot tell.

## Almanac

1. To be mad about something is to be trying to convince the group of it: mad about being the Mutant, or about being an Outsider. [outside: madness]
2. Hints count, and so does silence under questioning; whether the Mutant is doing it is always for the Storyteller to decide. [outside: madness, storyteller]
3. The Storyteller may then execute the Mutant, even outside nominations or at night, and declares it. [outside: death, storyteller]
4. An execution by day, before the day's own, is the day's one execution: no other happens by normal means, and the night follows. [D4, D4a]
5. An execution at night may happen though one happened that day; the night goes on, and the next day may have its own execution. It may equally follow the day's execution at once, before dusk. [D4b, L44]
6. Saying to the group "I am the Mutant" is madness. [outside: madness]
7. Telling one player privately that they are another Outsider (the Klutz) is madness. [outside: madness]
8. Claiming to be a Townsfolk and staying silent when asked whether they are the Mutant is madness. [outside: madness]
9. A denial delivered with a wink is madness. [outside: madness]
10. Madness is the player's conduct as it stands, not something the ability records: a Mutant who was mad while drunk may be executed as soon as they are sober. [D9, L45; Proposition 45]

## Outside the theory

- **madness**: the whole condition.
- **storyteller**: judging madness, and choosing to execute.
- **death**: an execution caused by an ability.
- **voting**: one execution per day, and an execution at night.
