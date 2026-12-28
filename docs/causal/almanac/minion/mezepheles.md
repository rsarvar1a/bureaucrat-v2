---
id: mezepheles
name: Mezepheles
type: minion
ability: "On your first night, you are told a secret word. Once per game, on the night after a good player first says this word, that player becomes evil permanently and is told so; you are not told. Whether this ability functions is judged on that night, not when the word is said."
flags: [once]
outside: [alignment, night-order, storyteller, other]
---

# Mezepheles

## Official ability

> You start knowing a secret word. The 1st good player to say this word becomes evil that night.

## Formal ability

> On your first night, you are told a secret word. Once per game, on the night after a good player first says this word, that player becomes evil permanently and is told so; you are not told. Whether this ability functions is judged on that night, not when the word is said.

- **"On your first night, you are told"**: "you start knowing" is one telling, made once (R10).
- **"Once per game … first says"**: only the first good player to say the word is marked. The night that follows is the ability's one occasion, whether or not it then works.
- **"becomes evil permanently and is told so; you are not told"**: who learns of the change, and that it has no end.
- **"judged on that night"**: the almanac's ruling. Saying the word only marks the player; the change is the effect of the night occasion (P2, P3).

## Instance

- Flags: `once`.
- When the Storyteller first hears a good player p say the word: p is marked (a record, not an effect).
- On the night that follows: `ChangeAlignment(p, evil)`, permanent, no source.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called on the first night) | `Wake`; `Tell` the word. | None. The telling fixes the word; it reports nothing that could be false. |
| `night` after the first good player p has said the word, once | None to the holder. | `ChangeAlignment(p, evil)`; `Wake(p)`; `Tell(p, "you are evil")`. |

## Experiential

First night: woken, shown one word. The domain is any word the Storyteller cares to write, which is not built from public things. After that the holder is never woken and never told anything, working or not: it is not told that a player turned, nor that one failed to.

A droisoned Mezepheles is still shown a word on its first night (P1). The almanac does not say whether that word could be a different one from the word the Storyteller listens for.

## Almanac

1. On its first night the Mezepheles is told the secret word. [P1, R10]
2. A good player who says the word, in public or in private, is marked only if the Storyteller hears them say it. [outside: other]
3. Only the first good player to say it is marked; nothing follows for a later one. [P1, E1: the one occasion is met]
4. The marked player becomes evil on the night that follows, not when they speak. [outside: night-order, alignment]
5. The Mezepheles is not told that a player turned. The player is told, on that night. [the occasion has no protocol to the holder; outside: alignment]
6. If the Mezepheles is functional on that night, the player turns evil even if the Mezepheles was droisoned when the word was said. [P2, P3]
7. If the Mezepheles is droisoned on that night, the player stays good, and the ability is used: no later player can be turned. [P3, P1, E1]
8. Once a player has been turned, the Mezepheles has no ability left and is taken off the night sheet. [P1, E1; outside: other]
9. The Storyteller chooses the word, during setup. [E6; outside: storyteller]

## Outside the theory

- **alignment**: a good player becoming evil, and being told so.
- **night-order**: that the change waits for the night.
- **storyteller**: the choice of word.
- **other**: a trigger on a word spoken, in public or private, that the Storyteller must hear; a once-per-game effect that contains no choice, so `spent` (P1) does not describe it and `Met` of a single occasion has to; an ability with nothing left to do being called lost.
