---
id: towncrier
name: Town Crier
type: townsfolk
ability: "Each night except the first, you are told whether a Minion nominated a player for execution today: yes or no. A nomination counts if the nominator was a Minion when nominating."
flags: []
outside: [voting, travellers, other]
---

# Town Crier

## Official ability

> Each night*, you learn if a Minion nominated today.

## Formal ability

> Each night except the first, you are told whether a Minion nominated a player for execution today: yes or no. A nomination counts if the nominator was a Minion when nominating.

- **"Each night except the first"**: the asterisk, written out.
- **"you are told … yes or no"**: the domain of the telling (R12).
- **"for execution"**: calling for an exile is not a nomination.
- **"was a Minion when nominating"**: the almanac marks the reminder at the nomination.

## Instance

- Flags: none.
- Creates nothing. It reads the day's record of nominations.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Tell` yes or no. | None. Truth (P4): yes iff some `Nominate(p, q)` today was made at a tick when p was a Minion. |

## Experiential

Each night except the first: woken, shown a nod or a shake: yes or no. A droisoned Town Crier is woken the same way; the answer need not be true (P4).

## Almanac

1. The answer is yes or no. [experiential]
2. It does not say which players are Minions or how many Minions nominated, only whether any did today. [P4]
3. The nomination is recorded when it is made, by a player who is a Minion then. [theory 2.3, E1; outside: voting]
4. A nomination counts whether or not it led to an execution. [outside: voting]
5. Calling for the exile of a Traveller is not a nomination. [outside: travellers]
6. If the Storyteller forgot, they may wake each Minion and ask whether it nominated today; the Minion must answer honestly. [outside: other]

## Outside the theory

- **voting**: nominations as recorded events.
- **travellers**: a call for exile is not a nomination.
- **other**: a Storyteller's question to another player, answered honestly, that belongs to no ability of that player.
