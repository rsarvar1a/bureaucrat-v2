---
id: witch
name: Witch
type: minion
ability: "Each night, choose a player: until the next dusk, if they nominate, they die. When just 3 players are alive, you lose this ability permanently."
flags: []
outside: [death, voting, travellers, night-order, other]
---

# Witch

## Official ability

> Each night, choose a player: if they nominate tomorrow, they die. If just 3 players live, you lose this ability.

## Formal ability

> Each night, choose a player: until the next dusk, if they nominate, they die. When just 3 players are alive, you lose this ability permanently.

- **"until the next dusk"**: "tomorrow" as an expiry. The curse is for one day.
- **"When just 3 players are alive, you lose this ability permanently"**: a change, read where each step comes to rest (theory E2), like any standing clause. The curse in force goes with the ability.

## Instance

- Flags: none.
- On the choice of p: `field cursed(p) [x, next dusk]`. While it is in force, p nominating causes `Die(p)`.
- In the first saturated state (theory E2) with exactly 3 players alive: `Lose(x)`, which marks x `Replaced` and creates nothing in its place.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p. | `field cursed(p) [x, next dusk]`. |
| `onNomination` by a cursed p | None. | `Die(p)`. The nomination stands. |
| `standing` | None. | When just 3 players are alive: `Lose(x)`. |

## Experiential

Each night while the ability is held: woken, asked for a player, answers any player at the table, themself included. Told nothing. Once three players are alive the Witch is not woken again; the number alive is public, so the holder can tell.

## Almanac

1. The chosen player dies if they nominate anyone on the next day, and their nomination still counts. [outside: death, voting]
2. The curse lasts one day. The same player may be chosen on any number of nights. [A7 expiry; domain of the `Ask`]
3. As soon as just three players are alive the curse is removed at once and the Witch acts no more. [A3, L8, taking the loss as x ceasing to be instantiated; outside: other]
4. The death is declared at the nomination; the vote on the nominee goes ahead. [outside: voting]
5. The Witch may curse themself, and dies on nominating. [domain of the `Ask`]
6. The curse is on the player: a cursed player who changes character is still cursed. [theory 2.4: a field's target is a player; E5]
7. The count of three is read as it changes, so a death later the same night removes a curse laid earlier that night. [E2; outside: night-order]
8. Calling for an exile is not nominating: the cursed player lives. [outside: travellers]

## Outside the theory

- **death**: dying on nominating.
- **voting**: nomination as the trigger, and that it still counts.
- **travellers**: exile is not a nomination.
- **night-order**: the Demon's kill coming after the Witch's choice.
- **other**: an ability lost by its own text while its holder lives and keeps the character: `Replaced` is the nearest record, but E4, E5 and P6 are the only things that set it.
