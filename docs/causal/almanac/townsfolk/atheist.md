---
id: atheist
name: Atheist
type: townsfolk
ability: "The Storyteller can break the game rules. If the Storyteller is executed, good wins, even if you are dead. During setup, every evil character is replaced by a Townsfolk or Outsider."
flags: [setup, worksWhenDead, standing]
outside: [setup, alignment, voting, win, storyteller, other]
---

# Atheist

## Official ability

> The Storyteller can break the game rules, and if executed, good wins, even if you are dead. [No evil characters]

## Formal ability

> The Storyteller can break the game rules. If the Storyteller is executed, good wins, even if you are dead. During setup, every evil character is replaced by a Townsfolk or Outsider.

- **"If the Storyteller is executed"**: the subject of "if executed" is the Storyteller, as the almanac says.
- **"even if you are dead"**: kept where the official text has it. The sources do not say whether it also covers the first sentence; the flag is on the whole instance.
- **"During setup, every evil character is replaced by a Townsfolk or Outsider"**: "[No evil characters]" written out.

## Instance

- Flags: `setup`, `worksWhenDead`, `standing`.
- Creates no instance or field. Setup: every Minion and Demon token is replaced by a Townsfolk or Outsider token.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | None. | All evil character tokens are removed and Townsfolk or Outsider tokens added to match the player count. |
| `standing` | None. | The Storyteller may make any event happen and any telling false. |
| `onExecution` (the Storyteller is executed) | None. | Good wins. |

## Experiential

Never woken; nothing is asked or told. A droisoned holder is shown nothing different.

## Almanac

1. With the Atheist in play there are no evil players: no Minions and no Demon. [outside: setup, alignment]
2. Any living player may nominate the Storyteller, who is executed if half or more of the living players vote. [outside: voting]
3. If the Storyteller is executed, good wins. [outside: win]
4. If the Storyteller is executed and no Atheist is in play, evil wins. [outside: win, other]
5. Good loses if only two players are alive. [outside: win]
6. The Storyteller may break any rule: kill a player by day or at night, tell a player something false, change a character, have the wrong number of Outsiders. [conflict: P4, P3; a functional instance may be told something false, and deaths and changes happen that no functional instance caused; outside: storyteller]
7. The win holds when the Atheist is dead. [A4, with `worksWhenDead`]

## Outside the theory

- **setup**: removing every evil character.
- **alignment**: no evil players.
- **voting**: nominating and executing the Storyteller.
- **win**: the wins and losses above.
- **storyteller**: unbounded discretion: any rule may be broken.
- **other**: a rule that holds when the Atheist is not in play, so no instance carries it.

## Jinxes

- Riot: during a riot, if the Storyteller is nominated, players vote; if the Storyteller is about to die the game ends, and if not they nominate again. [outside: jinx]
