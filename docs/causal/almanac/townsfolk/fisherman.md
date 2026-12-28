---
id: fisherman
name: Fisherman
type: townsfolk
ability: "Once per game, during the day, visit the Storyteller in private: the Storyteller chooses one piece of advice to help your team win, and you are told it."
flags: [once]
outside: [storyteller, alignment, other]
---

# Fisherman

## Official ability

> Once per game, during the day, visit the Storyteller for some advice to help your team win.

## Formal ability

> Once per game, during the day, visit the Storyteller in private: the Storyteller chooses one piece of advice to help your team win, and you are told it.

- **"in private"**: the visit and the advice are between the holder and the Storyteller; the town observes neither.
- **"the Storyteller chooses … you are told it"**: who chooses, and that the ability is a telling. It is true (P4) when the Storyteller believes that following it helps the holder's team win.
- **"one piece"**: a single `Tell`.

## Instance

- Flags: `once`.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, until spent, on a day the holder picks | The holder asks to use the ability; `Tell` one piece of advice, in private. | None. Truth (P4): the Storyteller believes that following the advice helps the holder's team win. |

## Experiential

Never woken at night. Once, on a day of their choosing: visits the Storyteller in private and is told one piece of advice. The domain is free text, not a set built from public things, so R12 holds a false telling only to being one piece of advice. A droisoned holder makes the same visit and is told advice that may be bad.

## Almanac

1. The holder chooses the day on which the occasion comes up. [E6]
2. The Storyteller chooses the content. [E6; outside: storyteller]
3. The content is advice on what to do and need not be a fact; it is true when the Storyteller believes that following it helps the holder's team win. [P4; outside: storyteller, alignment]
4. A droisoned Fisherman may be told bad advice. [P4]
5. After the visit the ability is spent. [P1, L11]

## Outside the theory

- **storyteller**: what the advice is, and that its truth is the Storyteller's belief about what helps.
- **alignment**: "your team".
- **other**: a telling whose domain is free text: the experiential cannot be built from public things.
