---
id: exorcist
name: Exorcist
type: townsfolk
ability: "Each night except the first, choose a player other than the one you chose last night: if they are the Demon, they are told that the Exorcist chose them and who you are, then they are not woken to use their ability tonight."
flags: []
outside: [night-order, death, public, other, jinx]
---

# Exorcist

## Official ability

> Each night*, choose a player (different to last night): the Demon, if chosen, learns who you are then doesn't wake tonight.

## Formal ability

> Each night except the first, choose a player other than the one you chose last night: if they are the Demon, they are told that the Exorcist chose them and who you are, then they are not woken to use their ability tonight.

- **"Each night except the first"**: the asterisk, written out.
- **"other than the one you chose last night"**: "different to last night", as a limit on the answer.
- **"they are told that the Exorcist chose them and who you are"**: what the Demon learns, exactly.
- **"not woken to use their ability"**: the Demon still wakes for other characters' abilities, and the rest of the Demon's ability goes on functioning.

## Instance

- Flags: none.
- On the choice of p, if p is the Demon with instance d: `Wake(p)`; `Tell(p, "the Exorcist chose you", holder(x))`; then `Met(night(d, tonight))` is set, so d's occasion for tonight does not run.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player other than last night's answer; `Choose` p. | If `registersAs(p, Demon)`: `Wake(p)`; `Tell(p, the Exorcist chose you; this player is the Exorcist)`. Then `Met(night(d, tonight))` for p's Demon instance d. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table except the one they answered last night. Told nothing. A droisoned Exorcist chooses in the same way, under the same limit; the Demon is told nothing and wakes as usual (P3).

## Almanac

1. If the chosen player is not the Demon, nothing happens and the Demon may attack. [P3]
2. If the chosen player is the Demon, the Demon is not woken to choose tonight, and is told that they cannot act and which player the Exorcist is. [outside: night-order, other]
3. The rest of the Demon's ability still functions: a Zombuul still survives its first death, a Pukka's victim from an earlier night still dies, a Shabaloth may still regurgitate. The Demon's instance stays functional; only its choosing occasion tonight is withheld. [A6, R1; outside: night-order]
4. The Exorcist may not choose the same player two nights running: that player is outside the domain of the ask. [experiential; outside: other]
5. A chosen Demon still wakes when another character's ability needs it to. [outside: night-order]
6. A night on which the Demon is not woken is not a choice by the Demon: a Po whose last choice was no one, then exorcised, still chooses three players on the night after. [P1; outside: other]
7. If the Demon's only kill would have come from tonight's choice, the Storyteller declares at dawn that nobody died. [outside: public, death]

## Outside the theory

- **night-order**: not waking another player for their own ability, while still waking them for others'.
- **death**: the kill that does not happen.
- **public**: the dawn announcement.
- **other**: one instance meeting another instance's occasion (written here as setting `Met`); a `Tell` to a player who is not the holder, as an effect; an ask whose domain depends on the holder's own last answer, which is not a public thing.
- **jinx**: Leviathan, Riot, Yaggababble.

## Jinxes

- Leviathan: if the Leviathan nominates and executes the Exorcist-chosen player, good wins. [outside: jinx]
- Riot: if Riot nominates and executes the Exorcist-chosen player, good wins. [outside: jinx]
- Yaggababble: if the Exorcist chooses the Yaggababble, the Yaggababble does not kill tonight. [outside: jinx]
