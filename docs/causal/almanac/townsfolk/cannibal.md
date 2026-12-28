---
id: cannibal
name: Cannibal
type: townsfolk
ability: "You have the ability of the last player who died by execution, bound to this one, until another player dies by execution; one that works even if dead is kept while you are dead; you are not told which ability. If that player was evil, you are poisoned until a good player dies by execution."
flags: [standing]
outside: [death, voting, alignment, night-order, storyteller, protection]
---

# Cannibal

## Official ability

> You have the ability of the recently killed executee. If they are evil, you are poisoned until a good player dies by execution.

## Formal ability

> You have the ability of the last player who died by execution, bound to this one, until another player dies by execution; one that works even if dead is kept while you are dead; you are not told which ability. If that player was evil, you are poisoned until a good player dies by execution.

- **"the last player who died by execution … until another player dies by execution"**: "recently killed executee", with its end. Executed and died, both; a day with no such death changes nothing.
- **"bound to this one"**: "have" is a standing grant (P5, R3). The almanac lets a dead Cannibal keep an ability that works when dead, which A2 allows a bound grant held by its granter's own holder (R60).
- **"you are not told which ability"**: unlike the Alchemist's grant, this one has no telling.
- **"you are poisoned until a good player dies by execution"**: the poisoning is a field from this ability on its own holder, with its end stated.

## Instance

- Flags: `standing`.
- When a player p dies by execution: the instance from the previous such death is `Replaced`; `new y [ability of p, holder(x), x, bound]`.
- If p was evil: `field droison(holder(x)) [x, until a good player dies by execution]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` (an alive player p is executed and dies) | None. The holder is told nothing. | The previous granted instance is `Replaced`. `new y [ability of p, holder(x), x, bound]`. If p is evil: `field droison(holder(x)) [x, until a good player dies by execution]`. If p is good: that field, if any, expires. |
| the occasions of y | Those of p's ability. | Those of p's ability, while y functions. |

## Experiential

Nothing is told about which ability is held. After a good player dies by execution: the experiential of that player's ability, with its own domains, from the time that character would next be called. After an evil player dies by execution: the experiential of an ability the Storyteller chooses, usually the one that player was bluffing, or nothing at all. A Cannibal droisoned from elsewhere is shown the experiential of the ability they hold.

## Almanac

1. When a good player dies by execution, the Cannibal has that player's ability, created at once whether or not the Cannibal is functional. [P5, R3]
2. When an evil player dies by execution, the Cannibal is poisoned and the ability does not function; what they are told may be false. [A5, P4]
3. The poisoning is a field from the Cannibal ability on its own holder and is not ended by suspending its source. [A9, L9, R8]
4. The poisoning ends when a good player dies by execution. [A7 expiry]
5. The poisoned Cannibal may be woken as some character would be, and the Storyteller chooses which ability to pretend, such as the one the executed player was bluffing. [conflict: R9, P5; R9 makes the presentation a must, and P5 makes the instance the executed player's own ability]
6. Each death by execution replaces the previous ability. [theory 2.3 `Replaced`, A2]
7. Executing a dead player, or a living player who does not die, grants nothing. [outside: death, voting]
8. The Cannibal is not told which ability they have. [definition of the protocol]
9. A Cannibal who dies keeps a granted ability that works when dead (stated or implied: Recluse, Ravenkeeper, Sweetheart) and loses the Cannibal ability. [A4 for the husk; A2, R60, L48]
10. The granted ability is called at night when its character would be; one that tells at the start is used on the night it is gained. [P5, L12; outside: night-order]
11. On a day with no death by execution the Cannibal keeps the ability they have. [theory 2.3: nothing is `Replaced`]
12. A granted standing ability applies to the Cannibal as holder: with the Soldier's, the Demon cannot kill them. [A6; outside: protection]

## Outside the theory

- **death**: dying by execution as distinct from being executed.
- **voting**: execution.
- **alignment**: whether the executed player is good or evil.
- **night-order**: when the granted ability is called.
- **storyteller**: which ability a poisoned Cannibal is shown.
- **protection**: the Soldier example.

## Jinxes

- Butler: if the Cannibal gains the Butler ability, the Cannibal is told so. [outside: jinx]
- Juggler: if the Juggler guesses on their first day and dies by execution, that night the living Cannibal is told how many guesses were correct. [outside: jinx]
- Princess: if the Cannibal nominated, executed and killed the Princess today, the Demon does not kill tonight. [outside: jinx]
- Zealot: if the Cannibal gains the Zealot ability, the Cannibal is told so. [outside: jinx]
