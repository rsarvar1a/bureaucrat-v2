---
id: innkeeper
name: Innkeeper
type: townsfolk
ability: "Each night except the first, choose 2 players: while this ability functions, they cannot die until dawn. The Storyteller chooses 1 of the 2: they are drunk until dusk."
flags: []
outside: [protection, death, storyteller, jinx]
---

# Innkeeper

## Official ability

> Each night*, choose 2 players: they can't die tonight, but 1 is drunk until dusk.

## Formal ability

> Each night except the first, choose 2 players: while this ability functions, they cannot die until dawn. The Storyteller chooses 1 of the 2: they are drunk until dusk.

- **"Each night except the first"**: the asterisk, written out.
- **"while this ability functions"**: the protection has this ability as its source, so an Innkeeper made drunk by their own choice protects nobody.
- **"until dawn"**: "tonight" for the protection.
- **"The Storyteller chooses 1 of the 2"**: who picks the drunk player.
- **"until dusk"**: tonight and the next day.

## Instance

- Flags: none.
- On the choice of p1 and p2: `field protected(p1) [x, dawn]`, `field protected(p2) [x, dawn]`.
- The Storyteller chooses q ∈ {p1, p2}: `field droison(q) [x, next dusk]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` 2 players; `Choose` p1, p2. | `field protected(p1) [x, dawn]`; `field protected(p2) [x, dawn]`. The Storyteller chooses q ∈ {p1, p2}; `field droison(q) [x, next dusk]`. |

## Experiential

Each night except the first: woken, asked for 2 players, answers any two players at the table (themself allowed). Told nothing, and not told which of the two is drunk. A droisoned Innkeeper chooses in the same way; nobody is protected and nobody is made drunk (P3).

## Almanac

1. A protected player cannot die at night, whether the death would come from the Demon or from a Townsfolk, Outsider, Minion or Traveller. [outside: protection]
2. The protection covers the night only and ends at dawn. [A7; outside: protection]
3. One of the two is drunk from the choice until the next dusk. [A7]
4. Which of the two is the Storyteller's choice; the player may be good or evil. [E6; outside: storyteller]
5. If the Innkeeper chooses themself and is the one made drunk, the drunkenness stays in force, the Innkeeper ability does not function, and neither protection is in force: the Innkeeper and the other chosen player may die tonight. [A9, L9, R8; outside: protection]
6. A player made drunk by the Innkeeper has no functioning ability until dusk: a drunk Fool executed the next day dies. [A5, A6; outside: death]
7. A player made drunk by the Innkeeper who uses their ability that night does so to no effect. [P1, P3]

## Outside the theory

- **protection**: "cannot die", as a field with a source and an expiry.
- **death**: the deaths the protection stops, and the Fool's.
- **storyteller**: which of the two is drunk.
- **jinx**: Leviathan, Riot.

## Jinxes

- Leviathan: if the Leviathan nominates and executes an Innkeeper-protected player, good wins. [outside: jinx]
- Riot: if Riot nominates and executes an Innkeeper-protected player, good wins. [outside: jinx]
