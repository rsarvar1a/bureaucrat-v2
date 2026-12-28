---
id: legion
name: Legion
type: demon
ability: "Each night except the first, the Storyteller may choose a player: they die. While this ability functions, a vote in which only evil players voted counts as zero, and you register as a Minion as well as a Demon. [Most players are Legion]"
flags: [setup, standing]
outside: [setup, voting, alignment, registration, death, storyteller, win, public, night-order, other]
---

# Legion

## Official ability

> Each night*, a player might die. Executions fail if only evil voted. You register as a Minion too. [Most players are Legion]

## Formal ability

> Each night except the first, the Storyteller may choose a player: they die. While this ability functions, a vote in which only evil players voted counts as zero, and you register as a Minion as well as a Demon. [Most players are Legion]

- **"the Storyteller may choose a player"**: "might die", with who chooses. It is one death a night for all Legion together, not one each.
- **"a vote in which only evil players voted counts as zero"**: what "executions fail" means; the almanac puts the failure in the tally.
- **"register as a Minion as well as a Demon"**: "too".

## Instance

- Flags: `setup`, `standing`.
- One printed instance per Legion player.
- Standing: `field registersAs(holder(x), Minion) [x, none]`.
- Standing: a vote tally with no good voter is 0.
- Each night except the first, once for all instances: the Storyteller may choose p: `Die(p)`.
- Setup: most players are Legion; the rest are Townsfolk or Outsiders in any mix.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, once for all Legion | None. | The Storyteller may choose p: `Die(p)`. |
| `standing` | None. | `field registersAs(holder(x), Minion) [x, none]`. A tally with only evil voters is 0. |

## Experiential

This ability never wakes its holder and asks or tells them nothing. (At Demon Info on the first night the Legion players are woken together and see each other; that step is not this ability's.) A droisoned Legion is shown nothing different.

## Almanac

1. Setup: the numbers of good and evil players are roughly reversed (about seven Legion and three good at ten players). [outside: setup]
2. The players who are not Legion are Townsfolk or Outsiders in any combination. [outside: setup]
3. If at least one good player voted and the nominee is about to die, the execution goes ahead as normal. [outside: voting]
4. If only evil players voted, the tally for that nominee is zero. [outside: voting, alignment]
5. Each Legion registers as a Minion and as a Demon. [outside: registration]
6. The Storyteller chooses who dies at night, if anyone; one player a night. [E6; outside: death, storyteller]
7. If only one good player is alive, the Storyteller may declare that evil wins. [outside: win, storyteller]
8. The Storyteller may give the Legion players no bluffs. [outside: other, storyteller]
9. At Demon Info on the first night all Legion players are woken together; the Storyteller may point out who is not Legion. [outside: night-order]
10. The Storyteller may instead announce a zero tally as successful, secretly mark the player who is really about to die, and execute that player when nominations end. [outside: voting, public, storyteller]
11. A nominee with fewer votes, one of them good, is executed in place of one whose votes were all evil. [outside: voting]

## Outside the theory

- **setup**: most players are one Demon.
- **voting**: tallies, "about to die", executions.
- **alignment**: which voters are evil.
- **registration**: registering as a Minion too.
- **death**: the night kill.
- **storyteller**: "might die"; declaring an early win; bluffs; the secret tally.
- **win**: evil declared the winner with one good player alive.
- **public**: announcing a tally other than the one kept.
- **night-order**: Demon Info.
- **other**: one occasion shared by many instances (one death a night, not one per Legion); Demon bluffs.

## Jinxes

- Engineer: if Legion is created, all evil players become Legion. If Legion is in play, the Engineer starts knowing this and has no ability. [outside: jinx]
- Hatter: if Legion is created, all evil players become Legion. If Legion is in play, the Hatter has no ability. [outside: jinx]
- Magician: if the Magician is in play, at Demon Info Legion wake in separate groups; each group is told which players are good, but not the Magician. [outside: jinx]
- Minstrel: if Legion died by execution today, Legion keeps their ability, but the Minstrel might be told they are Legion. [outside: jinx]
- Politician: the Politician might register as evil to Legion. [outside: jinx]
- Preacher: if the Preacher chooses Legion, Legion keeps their ability, but the Preacher might be told they are Legion. [outside: jinx]
- Summoner: if Legion is summoned, all evil players become Legion. [outside: jinx]
- Zealot: the Zealot might register as evil to Legion. [outside: jinx]
