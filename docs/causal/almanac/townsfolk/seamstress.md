---
id: seamstress
name: Seamstress
type: townsfolk
ability: "Once per game, at night, choose 2 players other than yourself: you are told whether they are the same alignment: yes or no."
flags: [once]
outside: [alignment]
---

# Seamstress

## Official ability

> Once per game, at night, choose 2 players (not yourself): you learn if they are the same alignment.

## Formal ability

> Once per game, at night, choose 2 players other than yourself: you are told whether they are the same alignment: yes or no.

- **"other than yourself"**: "not yourself", as a limit on the answer.
- **"you are told … yes or no"**: the domain of the telling (R12).

## Instance

- Flags: `once`.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or 2 players p1, p2 other than the holder; if 2 players, `Tell` yes or no. | None. Truth (P4): yes iff p1 and p2 have the same alignment at the tick judged. |

## Experiential

Each night until spent: woken, asked, answers no or any two players at the table other than themself (alive or dead, Travellers included). On choosing, shown a nod or a shake: yes or no. After choosing: not woken again. A droisoned Seamstress chooses and is answered in the same way; the answer need not be true, and the choice is spent (P4, L11).

## Almanac

1. The information is given once per game. [L11]
2. The domain of the ask is any two players other than the holder: alive, dead, or Travellers. [experiential]
3. Each night until spent the Seamstress is woken and may answer no; then nothing happens. [P1]
4. Yes means the two players have the same alignment; no means they do not. [P4; outside: alignment]
5. After choosing, the Seamstress is not woken again. [L11]
6. The answer reads alignment, not character: a Townsfolk changed into a Minion who remains good is the same alignment as a good Townsfolk. [outside: alignment]

## Outside the theory

- **alignment**: two players having the same alignment, and alignment surviving a character change.
