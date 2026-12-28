---
id: savant
name: Savant
type: townsfolk
ability: "Each day, you may visit the Storyteller once, in private: the Storyteller chooses 2 statements and you are told both. Exactly 1 is true and 1 is false, and you are not told which."
flags: []
outside: [storyteller, public, other]
---

# Savant

## Official ability

> Each day, you may visit the Storyteller to learn 2 things in private: 1 is true & 1 is false.

## Formal ability

> Each day, you may visit the Storyteller once, in private: the Storyteller chooses 2 statements and you are told both. Exactly 1 is true and 1 is false, and you are not told which.

- **"you may visit the Storyteller once"**: the holder starts the occasion, at most once a day.
- **"the Storyteller chooses 2 statements"**: who picks the information.
- **"Exactly 1 is true and 1 is false"**: the truth condition on the pair; a droisoned Savant's pair is free of it.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, at most once, when the holder visits | The holder asks for a private word; `Tell` two statements. | None. Truth (P4): exactly one of the two statements holds. |

## Experiential

Each day: may go to the Storyteller in private, once, and is told two statements about the game. Not told which is true. A droisoned Savant visits in the same way and is told two statements: both may be true, both false, or one of each (P4).

## Almanac

1. The Storyteller chooses the two statements; one must be true and one false, and the Savant is not told which. [E6, P4; outside: storyteller]
2. The visit is the Savant's to start, and is private: the town cannot hear what is said. [outside: other, public]
3. The Savant may decline to visit: the day's occasion is then not met. [P1]
4. A droisoned Savant may be told two true statements or two false ones. [P4]
5. The visit happens at most once per day. [P1]
6. The statements should be about the game and should not name the Demon outright. [outside: storyteller]

## Outside the theory

- **storyteller**: what the two statements are.
- **public**: the town sees the visit and hears none of it.
- **other**: an occasion the holder opens, by day; and a `Tell` whose domain is free statements, not built from players, characters and fixed ranges, so R12 has no domain to hold a false telling to.
