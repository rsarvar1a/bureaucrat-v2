---
id: goblin
name: Goblin
type: minion
ability: "When you are nominated, you may publicly claim to be the Goblin before the vote. If you did so today and are executed today, your team wins."
flags: [public]
outside: [public, win, voting, death, jinx]
---

# Goblin

## Official ability

> If you publicly claim to be the Goblin when nominated & are executed that day, your team wins.

## Formal ability

> When you are nominated, you may publicly claim to be the Goblin before the vote. If you did so today and are executed today, your team wins.

- **"before the vote"**: the claim counts only between the nomination and the voting.
- **"If you did so today and are executed today"**: the claim lasts until dusk, and the execution need not come from that nomination.

## Instance

- Flags: `public`.
- On the claim: `field claimed(holder(x)) [x, dusk]`.
- On the holder's execution while it is in force: the holder's team wins.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onNomination` of the holder | The holder says aloud that they are the Goblin, or does not. The Storyteller declares the claim to the group. | `field claimed(holder(x)) [x, dusk]`. |
| `onExecution` of the holder | None. | If claimed today: the holder's team wins. |

## Experiential

Never woken. When nominated, may claim aloud; the Storyteller repeats the claim to the group. Any player who makes the claim is answered in exactly the same way.

## Almanac

1. If the Goblin is executed on a day they claimed to be the Goblin when nominated, evil wins. [outside: win, voting]
2. The claim must be made when nominated and before the votes, so that everyone hears it. [outside: public, voting]
3. Executed without having claimed, the Goblin dies and the game goes on. [outside: voting, death]
4. A claim made on an earlier day does not count. [A7 expiry at dusk]
5. Any player may claim to be the Goblin when nominated. The Storyteller acts as if they were: declares the claim and pretends to place the reminder. [outside: public]
6. The Storyteller declares every such claim to the whole group. [outside: public]
7. A Goblin who claims at one nomination and is executed that day after later nominations still wins. [definition of the effect]

## Outside the theory

- **public**: a claim made aloud, and the Storyteller's public handling of it, identical for a true Goblin and a false one.
- **win**: the Goblin's team winning.
- **voting**: nomination and execution as triggers.
- **death**: an execution that simply kills.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Cerenovus: The Cerenovus may choose to make a player mad that they are the Goblin. [outside: jinx]
- Plague Doctor: If the Storyteller would gain the Goblin ability, a Minion gains it, and learns this. [outside: jinx]
