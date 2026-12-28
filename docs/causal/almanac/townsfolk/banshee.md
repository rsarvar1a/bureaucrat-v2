---
id: banshee
name: Banshee
type: townsfolk
ability: "When the Demon's ability kills you, all players are told that the Banshee has died. From then on, permanently and though dead, you may nominate twice per day and vote twice per nomination, needing no vote token."
flags: []
outside: [death, voting, public, win, other]
trigger: "the Demon killing its holder"
sheet: reminder
---

# Banshee

## Official ability

> If the Demon kills you, all players learn this. From now on, you may nominate twice per day and vote twice per nomination.

## Formal ability

> When the Demon's ability kills you, all players are told that the Banshee has died. From then on, permanently and though dead, you may nominate twice per day and vote twice per nomination, needing no vote token.

- **"When the Demon's ability kills you"**: judged at the death. A Banshee who is droisoned then, or dies another way, gets nothing, then or later.
- **"all players are told that the Banshee has died"**: a public announcement, made by the Storyteller.
- **"permanently and though dead"**: "from now on" with its end stated, and the exception the official text leaves implied: the holder is dead for all of it.
- **"needing no vote token"**: the votes are not the one vote a dead player has.

## Instance

- Flags: none.
- On the holder's death by the Demon's ability: `field doubled(holder(x)) [none, none]` (notation of this entry). It has no source, because x is a husk from the death on (A4). The Sweetheart's field was written this way until R59 gave it its ability as source; whether the Banshee's should follow its ability the same way is not ruled.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` (killed by the Demon's ability) | None addressed to the holder. | All players are told that the Banshee has died. `field doubled(holder(x)) [none, none]`: the holder may nominate twice per day and vote twice on each nomination. |

## Experiential

Nothing is addressed to the holder. The announcement is public and is made only if the ability was functional at the death, so a Banshee killed by the Demon who hears no announcement learns their ability was not working: the showing is not the same working or not.

## Almanac

1. While alive the Banshee nominates and votes as any player does. [outside: voting]
2. Once the ability has triggered the dead Banshee may nominate twice per day. [outside: voting]
3. They may vote on any nomination without a vote token, and twice on the same nomination. [outside: voting]
4. The ability triggers only if the Demon kills the Banshee; dying by execution or to another ability does not count. [outside: death]
5. A Banshee who is droisoned when the Demon kills them is not announced and has no extra nomination or vote for the rest of the game. [P2, P3, R1]
6. When it triggers, all players are told that the Banshee has died. [outside: public]
7. When it does not trigger, nothing is announced, and the holder is not shown what a working Banshee would be shown. [conflict: R9, if the announcement is read as part of the protocol]
8. The powers hold while the holder is dead. [A7, for a field with no source; A4 makes the printed instance a husk]
9. The two votes are counted from two raised hands, or by counting one vote twice. [outside: voting]
10. If all good players are dead the game continues, since the Banshee can still nominate. [outside: win]

## Outside the theory

- **death**: attributing the death to the Demon's ability.
- **voting**: nominations and votes, and the limits on the dead.
- **public**: an announcement to the whole town.
- **win**: the game continuing with every good player dead.
- **other**: whether the powers are a kept state, as written here, or the ability itself working when dead: the sources do not say what droisoning a dead Banshee does.

## Jinxes

- Leviathan: each night except the first, the Leviathan chooses an alive good player (different to previous nights): a chosen Banshee dies and gains their ability. [outside: jinx]
- Riot: the same, with Riot. [outside: jinx]
- Vortox: if the Vortox kills the Banshee, all players are told that the Banshee has died. [outside: jinx]
