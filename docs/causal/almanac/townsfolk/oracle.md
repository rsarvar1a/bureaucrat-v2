---
id: oracle
name: Oracle
type: townsfolk
ability: "Each night except the first, you are told how many dead players are evil: a number from 0 upward."
flags: []
outside: [alignment, night-order, travellers]
---

# Oracle

## Official ability

> Each night*, you learn how many dead players are evil.

## Formal ability

> Each night except the first, you are told how many dead players are evil: a number from 0 upward.

- **"Each night except the first"**: the asterisk, written out.
- **"you are told … a number from 0 upward"**: the domain of the telling (R12).

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Tell` n. | None. Truth (P4): n is the number of players who are dead and evil at the tick judged. |

## Experiential

Each night except the first: woken, shown a number of fingers, from 0 to the number of players at the table. (The tighter bound, the number dead when the Oracle is called, is not public until dawn.) A droisoned Oracle is shown a number in the same range that need not be true (P4).

## Almanac

1. The Oracle is called after the Demon, so the count is of the players dead when dawn breaks. [P2; outside: night-order]
2. Every dead evil player counts: Minions, Demons, evil Travellers, and Townsfolk or Outsiders turned evil. [outside: alignment]
3. The count reads current alignment, not the alignment printed on the character. [outside: alignment]
4. If every dead player is good, the number is 0. [P4]
5. An exiled evil Traveller is dead and counts. [outside: travellers, alignment]

## Outside the theory

- **alignment**: being evil, and alignment differing from the character's printed one.
- **night-order**: that the Oracle is called after the Demon's kill.
- **travellers**: exile leaves a Traveller dead.
