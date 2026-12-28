---
id: minstrel
name: Minstrel
type: townsfolk
ability: "When a Minion dies by execution, every other player except Travellers is drunk until dusk tomorrow, while this ability functions."
flags: []
outside: [death, voting, travellers]
---

# Minstrel

## Official ability

> When a Minion dies by execution, all other players (except Travellers) are drunk until dusk tomorrow.

## Formal ability

> When a Minion dies by execution, every other player except Travellers is drunk until dusk tomorrow, while this ability functions.

- **"dies by execution"**: executed and died, both.
- **"every other player"**: every player but the holder, of any type and alignment, alive or dead.
- **"until dusk tomorrow"**: the expiry, as the official text has it.
- **"while this ability functions"**: the drunkenness is a field with this ability as its source, as every droison field in the theory's role table is. The official entry does not say what happens if the Minstrel dies or is droisoned before that dusk.

## Instance

- Flags: none.
- When a Minion dies by execution: one `field droison(Q) [x, dusk tomorrow]`, Q being every non-Traveller other than holder(x). It is one effect (one reminder, "Everyone Is Drunk"), in force or not as a whole (theory A8).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onExecution` (a Minion is executed and dies) | None. | One `field droison(Q) [x, dusk tomorrow]`, on every player q ≠ holder(x) who is not a Traveller. |

## Experiential

Never woken; nothing is asked or told. A droisoned holder is shown nothing different.

## Almanac

1. The drunkenness begins at once and lasts through that night and the whole of the following day. [A7 expiry]
2. Townsfolk, Outsiders, Minions and Demons are made drunk; Travellers are not. [outside: travellers]
3. A Minion who dies at night triggers nothing. [definition of the occasion; outside: death]
4. A dead Minion who is executed does not die again, and a Minion who is executed and does not die has not died: neither triggers the ability. [outside: death, voting]
5. If the Minstrel is droisoned when a Minion dies by execution, nobody is made drunk. [P2, P3]
6. A player who is not a Minion dying by execution triggers nothing. [definition of the occasion]
7. An execution caused by an ability (the Judge's) counts. [outside: voting]
8. While the fields are in force the drunk players' abilities do not function: the Demon's choice kills nobody, a Devil's Advocate protects nobody, and a drunk Zombuul has no ability and dies when executed. [A5, A6, P3]
9. A Minion dying by execution on the following day makes everyone drunk again; the Minstrel is not a target of their own fields, so the ability functions. [P3, A7]
10. An exiled Traveller is not an executed Minion: nothing triggers, and the earlier fields end at their dusk. [A7 expiry; outside: travellers]

## Outside the theory

- **death**: dying by execution; a dead player cannot die again.
- **voting**: execution, including one an ability causes.
- **travellers**: Travellers are not made drunk; exile is not execution.

## Jinxes

- Legion: if Legion died by execution today, Legion keeps their ability, but the Minstrel might learn they are Legion. [outside: jinx]
