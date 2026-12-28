---
id: flowergirl
name: Flowergirl
type: townsfolk
ability: "Each night except the first, you are told whether a Demon voted on a nomination for execution today: yes or no. A vote counts if the voter was a Demon when voting, alive or dead."
flags: []
outside: [voting, travellers, other]
---

# Flowergirl

## Official ability

> Each night*, you learn if a Demon voted today.

## Formal ability

> Each night except the first, you are told whether a Demon voted on a nomination for execution today: yes or no. A vote counts if the voter was a Demon when voting, alive or dead.

- **"Each night except the first"**: the asterisk, written out.
- **"you are told … yes or no"**: the domain of the telling (R12).
- **"on a nomination for execution"**: raising a hand for an exile or anything else is not a vote.
- **"was a Demon when voting, alive or dead"**: the almanac reads the vote at the time it was cast, and counts dead Demons.

## Instance

- Flags: none.
- Creates nothing. It reads the day's record of votes.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Tell` yes or no. | None. Truth (P4): yes iff some `Vote(p)` on a nomination today was cast at a tick when p was a Demon. |

## Experiential

Each night except the first: woken, shown a nod or a shake: yes or no. A droisoned Flowergirl is woken the same way; the answer need not be true (P4).

## Almanac

1. A Demon's vote counts whether or not the nominee was executed. [outside: voting]
2. A raised hand that is not a vote on a nomination (an exile, an informal show of hands) does not count. [outside: voting, travellers]
3. If the Demon is a different player by the time the Flowergirl is called, the answer is about the player who was the Demon when voting: the content is about a recorded event, not the token state at the tick judged. [theory 2.3, E1, P4; outside: voting]
4. With several Demons, dead ones included, the answer is yes if any of them voted. [P4; outside: voting]
5. The record is kept from dawn to the night's call, whether or not the Flowergirl is functional by day; only the telling is judged. [P2, P4]
6. If the Storyteller forgot, they may wake the Demon and ask whether it voted today; the Demon must answer honestly. [outside: other]

## Outside the theory

- **voting**: votes as recorded events, and what counts as a vote.
- **travellers**: exile votes do not count.
- **other**: a Storyteller's question to another player, answered honestly, that belongs to no ability of that player.
