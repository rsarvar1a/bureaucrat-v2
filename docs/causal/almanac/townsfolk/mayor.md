---
id: mayor
name: Mayor
type: townsfolk
ability: "If only 3 players are alive at the end of a day on which no execution occurred, your team wins. When you would die at night, the Storyteller may choose another player: you stay alive and they die instead, if they can die."
flags: [standing]
outside: [win, death, protection, storyteller, public, travellers, fabled, alignment, voting]
---

# Mayor

## Official ability

> If only 3 players live & no execution occurs, your team wins. If you die at night, another player might die instead.

## Formal ability

> If only 3 players are alive at the end of a day on which no execution occurred, your team wins. When you would die at night, the Storyteller may choose another player: you stay alive and they die instead, if they can die.

- **"at the end of a day on which no execution occurred"**: when the win is checked.
- **"When you would die at night, the Storyteller may choose another player"**: "might", with who decides.
- **"you stay alive and they die instead, if they can die"**: the death is moved, not copied; if the chosen player is dead or protected, nobody dies.

## Instance

- Flags: `standing`.
- Creates no instance or field. Replaces a `Die(holder(x))` at night by `Die(q)` for a q the Storyteller chooses.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| end of `day` | None. | If exactly three players are alive and nobody was executed that day: the game ends and the holder's team wins. |
| `onDeath` (the holder would die at night) | None. | The Storyteller chooses: `Die(holder(x))` stands, or it is replaced by `Die(q)` for another player q. |

## Experiential

Never woken; nothing is asked or told. A droisoned holder is shown nothing different.

## Almanac

1. When the Mayor would die at night the Storyteller chooses whether the Mayor dies, or stays alive while another player dies instead. [E6; outside: death, storyteller]
2. Nobody is told how a player died at night, only that they died. [outside: public]
3. At dusk, if exactly three players are alive and nobody was executed that day, the game ends and good wins. [outside: win]
4. Travellers count among the three, and an exile is not an execution. [outside: travellers]
5. Fabled do not count among the three, because the Storyteller is not a player. [theory 1, R62; outside: fabled]
6. If the player chosen in the Mayor's place is dead, is the Soldier when the Demon attacked, or is protected by the Monk, nobody dies that night. [outside: protection, death]
7. An evil Mayor's win is evil's. [outside: alignment, win]
8. A day with no nominations, or with a tied vote, has no execution. [outside: voting]

## Outside the theory

- **win**: winning at the end of a day.
- **death**: replacing one death by another.
- **protection**: a replacement death that is prevented.
- **storyteller**: whether to move the death, and onto whom.
- **public**: deaths announced without their cause.
- **travellers**: Travellers counted as players; exile.
- **fabled**: Fabled not counted.
- **alignment**: "your team".
- **voting**: what counts as an execution occurring.

## Jinxes

- Leviathan: if the Leviathan and the Mayor are alive on day 5 and no execution occurs, good wins. [outside: jinx]
- Riot: the Mayor may choose to stop the riot; if they do so when only 1 Riot is alive, good wins, otherwise evil wins. [outside: jinx]
