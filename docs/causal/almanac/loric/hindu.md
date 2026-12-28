---
id: hindu
name: Hindu
type: loric
ability: "When one of the first 4 players to die dies, the Storyteller chooses a Traveller character: that player immediately becomes it, alive again, and keeps their alignment. The Storyteller declares which Traveller they are."
flags: [standing, public]
outside: [fabled, death, travellers, alignment, win, storyteller, public, other]
---

# Hindu

## Official ability

> The first 4 players to die are immediately reincarnated as Travellers of the same alignment.

## Formal ability

> When one of the first 4 players to die dies, the Storyteller chooses a Traveller character: that player immediately becomes it, alive again, and keeps their alignment. The Storyteller declares which Traveller they are.

- **"the Storyteller chooses a Traveller character"**: the almanac: the Storyteller, not the player, chooses which.
- **"alive again"**: "reincarnated": the almanac calls it a new life, and players "die as normal" only after the fourth.
- **"keeps their alignment"**: "of the same alignment".
- **"declares"**: the almanac: the new character is announced.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- `reincarnated`: a count from 0 to 4 (a monotone record).
- On `Die(p)` while the count is under 4: the Storyteller chooses a Traveller c; `Change(p, c)`; `Revive(p)`; alignment unchanged; the count rises by 1.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| the death of any player, the first 4 times | `Tell(all, "p is now the Traveller c")`. | `Change(p, c)` and p is alive again, with the alignment they had. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Everything is public: all players are told which Traveller the dead player has become. The player is told nothing in private by this ability; what the new Traveller character shows them is that character's experiential.

## Almanac

1. The first four players to die become Travellers, however they died. [outside: death, travellers]
2. The Storyteller chooses which Traveller, from the script's five recommended Travellers if it has five; the player does not choose. [E6; outside: travellers, storyteller]
3. The player's alignment stays what it was before the death. [outside: alignment]
4. Deaths are never simultaneous: a Demon that kills two players kills one, then the other, so "the first four" is well defined. [theory 1: one event per tick; outside: death]
5. If the Demon is one of the first four to die, the game ends and good wins. [outside: win]
6. After four players have died and become Travellers, a death is an ordinary death. [definition of the occasion]
7. Optional rule: if the Demon becomes a Traveller, a Minion becomes the Demon. [E5; outside: storyteller, win]
8. Example: an executed Princess becomes the Gangster. The former printed instance is replaced and a fresh one of the Traveller is created. [E5; outside: travellers]
9. Example: a Sweetheart dies and becomes a Traveller, and nobody is drunk "because the Sweetheart is no longer in play". The change replaces the Sweetheart's instance, so the field it sourced is no longer live. [E5, A7; R59, L49]
10. Example: an Engineer dies and becomes a Traveller; then a Po kills three in one night: the first two are the third and fourth deaths and become Travellers, the last dies as normal. [theory 1: one event per tick; outside: death]

## Outside the theory

- **fabled**: a Storyteller-held rule triggered by any player's death.
- **death**: every kind of death counting; deaths in sequence.
- **travellers**: becoming a Traveller in mid-game, chosen by the Storyteller.
- **alignment**: keeping alignment through the change.
- **win**: the Demon dying among the first four.
- **storyteller**: the choice of Traveller; the optional rule.
- **public**: declaring the new character.
- **other**: a death followed at once by a change and a return to life: E4 and E5 would each create a fresh printed instance, and the theory does not say how the two combine.
