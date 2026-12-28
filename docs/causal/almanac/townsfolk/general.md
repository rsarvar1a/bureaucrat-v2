---
id: general
name: General
type: townsfolk
ability: "Each night, you are told good, evil or neither: the alignment the Storyteller believes is winning."
flags: []
outside: [storyteller, alignment, night-order]
---

# General

## Official ability

> Each night, you learn which alignment the Storyteller believes is winning: good, evil, or neither.

## Formal ability

> Each night, you are told good, evil or neither: the alignment the Storyteller believes is winning.

- **"you are told good, evil or neither"**: the three-valued domain.
- **"the Storyteller believes"**: kept as written; the truth of the telling is the Storyteller's own judgement.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Tell` v ∈ {good, evil, neither}. | None. Truth (P4): v is what the Storyteller believes at the tick judged. |

## Experiential

Each night: woken, shown one of three signals: good, evil, neither.

## Almanac

1. Good winning is told as good, evil winning as evil; neither winning, or the Storyteller being unsure, as neither. [P4]
2. The Storyteller is the judge of which team is winning, on any factors. [outside: storyteller]
3. The judgement is made when the General is called; earlier events that night may enter it. [P2; outside: night-order]

## Outside the theory

- **storyteller**: the truth condition is a Storyteller belief; `Holds` has nothing to check.
- **alignment**: good and evil as teams.
- **night-order**: what the judgement can take in from earlier that night.
