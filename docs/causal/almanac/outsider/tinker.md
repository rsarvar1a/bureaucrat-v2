---
id: tinker
name: Tinker
type: outsider
ability: "The Storyteller may choose, at any time, that you die."
flags: [standing]
outside: [death, protection, storyteller, public]
---

# Tinker

## Official ability

> You might die at any time.

## Formal ability

> The Storyteller may choose, at any time, that you die.

- **"The Storyteller may choose"**: "might" is the Storyteller's open choice.
- **"at any time"**: by day or by night, with no occasion.

## Instance

- Flags: `standing`.
- At any tick the Storyteller chooses: `Die(holder(x))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | The Storyteller may choose `Die(holder(x))`. |

## Experiential

Nothing: never woken, asked or told. A droisoned Tinker is shown the same nothing; by P3 the ability cannot then kill them.

## Almanac

1. The Storyteller may kill the Tinker at any time, by day or night. [E6; outside: death, storyteller]
2. The Tinker cannot die by this ability while protected from death. [outside: protection]
3. A death by day is declared at once; a death at night is declared at dawn with the night's other deaths, without its cause. [outside: public]
4. The Storyteller may choose never to kill the Tinker. [outside: storyteller]
5. A Tinker beside a Tea Lady and another good player cannot die by this ability. [outside: protection]
6. A Tinker protected by the Innkeeper may be killed by this ability later the same night once the Innkeeper has died. [outside: protection]

## Outside the theory

- **death**: a death the Storyteller causes.
- **protection**: what stops it.
- **storyteller**: whether and when.
- **public**: how the death is announced.
