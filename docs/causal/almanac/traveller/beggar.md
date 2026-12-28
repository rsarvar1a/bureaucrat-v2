---
id: beggar
name: Beggar
type: traveller
ability: "You cannot vote for an execution without a vote token, and each vote spends one. A dead player may publicly give you their vote token: you are told whether they are good or evil. You are sober and healthy: you cannot become drunk or poisoned."
flags: [standing, public]
outside: [voting, public, alignment, travellers, other]
---

# Beggar

## Official ability

> You must use a vote token to vote. If a dead player gives you theirs, you learn their alignment. You are sober & healthy.

## Formal ability

> You cannot vote for an execution without a vote token, and each vote spends one. A dead player may publicly give you their vote token: you are told whether they are good or evil. You are sober and healthy: you cannot become drunk or poisoned.

- **"each vote spends one"**: one token per vote, however many are held.
- **"A dead player may publicly give you their vote token"**: the giving is the dead player's own declared act; nobody else may make it.
- **"you are told whether they are good or evil"**: the domain of the telling.
- **"you cannot become drunk or poisoned"**: "sober & healthy" is a standing state: droison that would land on the Beggar does not.

## Instance

- Flags: `standing`, `public`.
- Standing: `field soberHealthy(holder(x)) [x, none]`; a count `tokens(holder(x))`, starting at 0 (names of our own).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | holder(x) may vote for an execution only if `tokens` ≥ 1; each vote reduces it by 1. No droison is in force on holder(x). |
| `day`, each time a dead player q declares the gift | `Tell(holder(x), good or evil)`, privately. | q's vote token moves to holder(x). Truth (P4): the alignment of q. |

## Experiential

Never woken at night. Each time a dead player gives their vote token: told, privately, one of {good, evil}. The Beggar is never droisoned by rule, so the almanac gives no not-working case.

## Almanac

1. The Beggar cannot raise their hand to vote for an execution unless they hold a vote token. [outside: voting]
2. Each vote loses one token; a Beggar with several uses one at a time. [outside: voting]
3. Only a dead player may give their vote token, and having given it cannot vote; each dead player decides for themself, and nobody may move another player's token. [outside: voting, public]
4. When a player gives their token, the Beggar is told whether that player is good or evil. [P4; outside: alignment]
5. The Beggar nominates freely and votes on exiles freely. [outside: travellers]
6. When the Beggar dies they lose every token they had acquired and have one vote token, as any dead player has. [outside: voting]
7. Droison that would make the Beggar drunk or poisoned does not. [conflict: A8]
8. A vote token can be given only to a Beggar; no player may give one to anyone else, Beggar in play or not. [outside: voting]

## Outside the theory

- **voting**: vote tokens as things held, spent and given; who may vote.
- **public**: a dead player's declared gift.
- **alignment**: what the Beggar is told.
- **travellers**: exile votes being untouched by abilities.
- **other**: immunity to droison: A8 makes any active droison field on a player droison them.
