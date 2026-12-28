---
id: chambermaid
name: Chambermaid
type: townsfolk
ability: "Each night, choose 2 alive players other than yourself: you are told how many of them woke tonight because of their own ability: 0, 1 or 2."
flags: []
outside: [night-order, other, jinx]
---

# Chambermaid

## Official ability

> Each night, choose 2 alive players (not yourself): you learn how many woke tonight due to their ability.

## Formal ability

> Each night, choose 2 alive players other than yourself: you are told how many of them woke tonight because of their own ability: 0, 1 or 2.

- **"other than yourself"**: "(not yourself)".
- **"because of their own ability"**: a wake that belongs to an occasion of an ability the woken player holds; no other wake counts.
- **"0, 1 or 2"**: the domain of the telling.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` two alive players other than the holder; `Choose` p, q; `Tell` n ∈ {0, 1, 2}. | None. Truth (P4): n is how many of p, q have a `Wake` tonight in an occasion of an instance they hold. |

## Experiential

Each night on which at least two other players are alive: woken, asked for two players, answers two different alive players other than themself, shown a number of fingers from 0 to 2. Not woken otherwise; who is alive is public.

## Almanac

1. The two chosen must be alive and not the Chambermaid; a dead player is not a well-formed answer and the Storyteller asks again. [P1]
2. The telling is how many woke, not which. [P4]
3. Only a `Wake` in an occasion of the player's own ability counts. A wake for Minion or Demon information, for another character's ability, or by accident does not. [theory 7; outside: other]
4. A wake on an earlier night does not count. [outside: night-order]
5. A droisoned player who woke because of their ability counts: their protocol ran. [P1, R9]
6. If fewer than two other players are alive, the Chambermaid is not woken. [outside: other]
7. A player whose ability does not wake them on this night (an Assassin on the first night) does not count; one who wakes and declines to use the ability counts; one whose ability acts without waking them (a Gossip) does not. [theory 7, P1]
8. A Demon woken by the Exorcist's ability, and not by its own, does not count. [theory 7]
9. A Chambermaid made drunk by the player they choose (an evil Goon) may be told a false number that same night. Each step is judged when it is taken, so the telling is judged after the Goon's drunkenness has landed. [P13, L28]

## Outside the theory

- **night-order**: "tonight" as a span of the run; ticks carry no nights.
- **other**: wakes that belong to no ability (Minion and Demon information, accidents); an occasion that does not run because its ask has no well-formed answer.
- **jinx**: the jinxes below.

## Jinxes

- Mathematician: the Chambermaid can detect if the Mathematician will wake tonight. [outside: jinx]
