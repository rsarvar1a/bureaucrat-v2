---
id: yaggababble
name: Yaggababble
type: demon
ability: "On your first night as the Yaggababble, you are told a secret phrase the Storyteller chose. For each time you say it publicly in a day, the Storyteller may choose a player, at any time from then until the next dawn: they die."
flags: [public]
outside: [public, death, storyteller, setup, night-order, other]
---

# Yaggababble

## Official ability

> You start knowing a secret phrase. For each time you said it publicly today, a player might die.

## Formal ability

> On your first night as the Yaggababble, you are told a secret phrase the Storyteller chose. For each time you say it publicly in a day, the Storyteller may choose a player, at any time from then until the next dawn: they die.

- **"On your first night as the Yaggababble, you are told"**: "you start knowing" is a telling done once, on instantiation (R10).
- **"the Storyteller chose"**, **"the Storyteller may choose a player"**: who picks the phrase, and that "might die" is the Storyteller choosing whether and whom.
- **"at any time from then until the next dawn"**: the almanac lets the death come by day or in the night that follows, not only at night.
- **"For each time"**: one death allowed per saying; the count is of public sayings that day.

## Instance

- Flags: `public`.
- Creates no instance and no field.
- Reads a count of the holder's public sayings of the phrase since dawn (a public record, not a protocol event).
- Up to once per saying, the Storyteller chooses p: `Die(p)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (the first night) | `Wake`; `Tell` a phrase. | None. Truth (P4): the phrase told is the one whose sayings are counted. |
| `standing`, from each public saying until the next dawn | None. | The Storyteller may choose a player p: `Die(p)`. Judged at the tick before the death, not when the phrase was said. |

## Experiential

On the first night: woken, shown a phrase (free text of any length; the Storyteller's, not drawn from a public domain). Never woken again and never told whether a saying counted or caused a death. A Yaggababble not functional on that night is still shown a phrase, which need not be the one counted (P4, R10).

## Almanac

1. The phrase is chosen by the Storyteller at setup and may be of any length. [E6; outside: storyteller, setup]
2. On the first night the holder is woken and shown the phrase. [P1; outside: night-order]
3. After a saying, the Storyteller may apply a death at any time until the next dawn, by day or by night. [outside: death, storyteller]
4. A saying counts whether it stands alone or is part of a longer sentence. [outside: public]
5. n sayings in one day allow up to n deaths. [outside: public, death]
6. The Storyteller chooses who dies, and may apply fewer deaths than there were sayings. [E6; outside: storyteller]
7. Each death is judged when it would be applied. While the Yaggababble is droisoned no death is applied, whatever its state when the phrase was said; while it is functional a death may be applied even for a saying made while droisoned. Saying the phrase is not an occasion of x and is counted either way. [P2, P3]
8. Sayings on day d are counted in the night after day d; a death is marked in the night with a Dead reminder per saying. [outside: night-order]
9. A death applied by day may fall at a moment when another ability could have caused one (a nomination by a player nobody cursed); it is this ability's effect and nothing else's. [outside: death, storyteller]

## Outside the theory

- **public**: what counts as saying the phrase publicly, and the count of sayings as a record an ability reads.
- **death**: killing, by day or by night.
- **storyteller**: "might": whether, when and whom to kill.
- **setup**: the phrase is fixed at setup, before the instance tells it.
- **night-order**: when in the night the deaths are applied.
- **other**: a `Tell` whose domain is free text, not built from players, characters or fixed ranges.

## Jinxes

- Exorcist: if the Exorcist chooses the Yaggababble, no death is applied by this ability that night. [outside: jinx]
