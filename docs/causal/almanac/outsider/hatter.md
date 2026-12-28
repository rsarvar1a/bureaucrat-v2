---
id: hatter
name: Hatter
type: outsider
ability: "If you die, each Minion and Demon player may at that moment choose a character of their own type that no other player has chosen: they become it. A player whose character another has chosen must choose a new one."
flags: []
outside: [night-order, storyteller, other]
trigger: "its holder's death"
sheet: reminder
---

# Hatter

## Official ability

> If you died today or tonight, the Minion & Demon players may choose new Minion & Demon characters to be.

## Formal ability

> If you die, each Minion and Demon player may at that moment choose a character of their own type that no other player has chosen: they become it. A player whose character another has chosen must choose a new one.

- **"If you die ... at that moment"**: "died today or tonight" is a death trigger, resolved in the tick of the death, by day or at night (P11, R78); a player who dies and then becomes the Hatter does not set it off.
- **"of their own type"**: a Minion chooses a Minion, a Demon a Demon.
- **"that no other player has chosen"** and the last sentence: the almanac's rule against two players ending with one character.

## Instance

- Flags: none.
- For each Minion or Demon player p who chooses c: `Change(p, c)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath`, protocol at that tick | For each Minion and Demon player p: `Wake(p)`; `Tell(p, "the Hatter selected you")`; `Ask` a character or none; `Choose`. A choice of a character already chosen is refused and asked again. | `Change(p, c)` for each p who chose c; `Tell(p, "you are c")`. |

## Experiential

The holder is shown nothing. Each Minion and Demon player, at the Hatter's death: shown that the Hatter selected them, answers no or a character of their own type on the script; refused and asked again if another player has chosen that character. The almanac does not say what happens if the Hatter was droisoned when they died; by P1 they are still woken and choose, and by P3 nobody changes.

## Almanac

1. Each Minion and Demon player may become any character of the same type as their own. [E5]
2. Each may choose not to change. [domain of the `Ask`]
3. A player who becomes a new character has its ability afresh, including a "you start knowing" ability and a once-per-game ability that had been used. [E5, E2; theory 2.3: `spent` and `Met` belong to the instance]
4. Once a player has changed character, their former ability has no further effect on the game. [E5, A3, L7, L8]
5. If a player dies and then becomes the Hatter, nobody changes that night: the trigger belongs to the instance that was there at the death. [E3, P2]
6. No two players may choose the same character. If the character chosen is in play, the player who has it must choose a new one. [definition of the choice]
7. On the night of the death the Minions and Demon are woken, shown that the Hatter selected them, and each answers; then each is changed to what they chose. [outside: night-order]
8. Optional rule: the Demon may become a Minion and a Minion the Demon. [outside: storyteller]
9. Players who all decline keep their instances and everything sourced by them (a Vigormortis keeps its effects on a dead Minion). [no `Change`: E5 does not apply]
10. A Mastermind who declines after another player has chosen Mastermind is refused and must choose again. A player who becomes the Assassin may use the ability though a former Assassin used it: the new instance is unspent. [E5; theory 2.3]

## Outside the theory

- **night-order**: when the evil players are woken, and in what order they choose.
- **storyteller**: the optional rule across types.
- **other**: a death trigger whose protocol waits until night and is addressed to other players.

## Jinxes

- Legion: if Legion is created, all evil players become Legion. If Legion is in play, the Hatter has no ability. [outside: jinx]
- Leviathan: the Leviathan cannot enter play after day 5. [outside: jinx]
- Lil' Monsta: if the Hatter dies and the Demon chooses Lil' Monsta, they also choose a Minion to become. [outside: jinx]
- Summoner: if the Summoner creates a second living Demon, deaths tonight are arbitrary. [outside: jinx]
