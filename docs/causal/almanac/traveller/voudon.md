---
id: voudon
name: Voudon
type: traveller
ability: "While this ability functions, only you and dead players can vote for an execution; dead players need no vote token and spend none. The nominee with the most votes, at least 1, is executed; votes of half the alive players are not needed."
flags: [standing]
outside: [voting, public, travellers, registration, other]
---

# Voudon

## Official ability

> Only you & the dead can vote. They don't need a vote token to do so. A 50% majority isn't required.

## Formal ability

> While this ability functions, only you and dead players can vote for an execution; dead players need no vote token and spend none. The nominee with the most votes, at least 1, is executed; votes of half the alive players are not needed.

- **"While this ability functions"**: a standing state: when the Voudon is exiled, voting returns to normal for the rest of the day.
- **"for an execution"**: exile votes are not affected.
- **"need no vote token and spend none"**: the dead vote as often as they like.
- **"The nominee with the most votes, at least 1"**: what replaces the majority requirement.

## Instance

- Flags: `standing`.
- Standing: `field deadVote [x, none]` on the table (a name of our own; a field with no single target).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | Only holder(x) and dead players vote for an execution, without vote tokens. A nominee with at least one vote is about to die until another gets more. |

## Experiential

Never woken and told nothing in private. Every player observes who may raise a hand. The almanac does not rule on a droisoned Voudon; the theory gives no effect then (P3).

## Almanac

1. The Voudon and the dead may vote any number of times a day; the dead need no vote token and lose none by voting. [outside: voting]
2. Alive players other than the Voudon cannot vote: their hands stay down. [outside: voting, public]
3. A nominee with at least one vote is about to die until another nominee gets more; the one with the most votes is executed, and half the alive players is not required. [outside: voting]
4. If nobody who can vote does (on the first day only the Voudon can), nobody is executed. [outside: voting]
5. Who may nominate is unchanged: alive players may, dead players may not. [outside: voting]
6. Every player, alive or dead, may support an exile, of the Voudon or another Traveller. [outside: travellers]
7. If the Voudon is exiled while a player is about to die, that player is still about to die; alive players then vote as normal, and a later nominee replaces them only with more votes that are also at least half the alive players. [A4, A6; outside: voting, travellers]
8. A player who registers as dead may vote: an apparently dead Zombuul does. [outside: registration]

## Outside the theory

- **voting**: who may vote, vote tokens, the threshold, and "about to die".
- **public**: hands that must stay down.
- **travellers**: exile votes being untouched by abilities; exile of the Voudon.
- **registration**: counting as dead without being dead.
- **other**: a field on the whole table.
