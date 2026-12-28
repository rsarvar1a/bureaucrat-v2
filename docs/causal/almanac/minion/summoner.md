---
id: summoner
name: Summoner
type: minion
ability: "On your first night, you are told 3 not-in-play good characters. On the 3rd night, choose a player and a Demon character: the player becomes that Demon and evil, permanently, and is told. [No Demon]"
flags: [setup]
outside: [setup, alignment, win, night-order, public, jinx]
---

# Summoner

## Official ability

> You get 3 bluffs. On the 3rd night, choose a player: they become an evil Demon of your choice. [No Demon]

## Formal ability

> On your first night, you are told 3 not-in-play good characters. On the 3rd night, choose a player and a Demon character: the player becomes that Demon and evil, permanently, and is told. [No Demon]

- **"you are told 3 not-in-play good characters"**: "you get 3 bluffs" as a telling.
- **"choose a player and a Demon character"**: "of your choice" covers both.
- **"becomes that Demon and evil, permanently, and is told"**: a character change (E5) and an alignment change, with the telling to the changed player.

## Instance

- Flags: `setup`.
- Setup: the Demon token is replaced by a Townsfolk token.
- On the choice of p and d: `Change(p, d)`; `ChangeAlignment(p, evil)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called on the first night) | `Wake`; `Tell` three good characters. | None. Truth (P4): none of the three is in play. |
| `night` 3 | `Wake`; `Ask` a player and a Demon character; `Choose` p, d. | `Change(p, d)`; `ChangeAlignment(p, evil)`; `Wake(p)`; `Tell(p, "you are d", "you are evil")`. |

## Experiential

First night: woken, shown three different Townsfolk or Outsiders on the script. Third night: woken, asked for a player and a Demon, answers any player at the table (themself included) and any Demon on the script. Told nothing. A droisoned Summoner chooses the same way on the third night and nobody changes (P1, P3).

## Almanac

1. The Summoner may choose any player, themself included. [domain of the `Ask`]
2. The new Demon is not told who the Minions are, and they are not told who the Demon is. [outside: night-order]
3. The game does not end for having no Demon in the first two days. [outside: win]
4. If the Summoner cannot create a Demon, by being dead, or droisoned on the third night, good wins. [A6, P1, P3; outside: win]
5. The new Demon acts on the night it is created. [E5; outside: night-order]
6. In setup the Demon is removed and a Townsfolk added. [outside: setup]
7. On the first night the Summoner is shown three not-in-play good characters. [P1, P4]
8. On the third night the chosen player's token is replaced by the Demon's; they are woken, shown the Demon, and shown that they are evil. [E5; outside: alignment]
9. What the new Demon's ability does on arriving happens then (a summoned Leviathan is announced at the next dawn). [E2, P2; outside: public]

## Outside the theory

- **setup**: no Demon in the bag.
- **alignment**: the summoned player becoming evil.
- **win**: no Demon without the game ending, and good winning if none can be made.
- **night-order**: numbered nights; the new Demon acting the same night; the Minion and Demon information steps.
- **public**: a summoned Demon's announcement.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: The Alchemist-Summoner does not get bluffs, and chooses which Demon but not which player. If they die before this happens, evil wins. [No Demon] [outside: jinx]
- Clockmaker: The Summoner registers as the Demon to the Clockmaker. [outside: jinx]
- Courtier: If the living Summoner has no ability, the Storyteller has the Summoner ability. [outside: jinx]
- Engineer: If the living Summoner is removed from play, the Storyteller has the Summoner ability. [outside: jinx]
- Hatter: If the Summoner creates a second living Demon, deaths tonight are arbitrary. [outside: jinx]
- Kazali: If the Summoner creates a second living Demon, deaths tonight are arbitrary. [outside: jinx]
- Legion: If Legion is summoned, all evil players become Legion. [outside: jinx]
- Lord of Typhon: If a Lord of Typhon is summoned, they must neighbor a Minion & their other neighbor becomes an evil Minion. [outside: jinx]
- Marionette: If there would be a Marionette in play, they enter play after the Demon & must start as their neighbor. [outside: jinx]
- Pit-Hag: If the Summoner creates a second living Demon, deaths tonight are arbitrary. [outside: jinx]
- Poppy Grower: If the Poppy Grower is alive on the 3rd night, the Summoner chooses which Demon but not which player. [outside: jinx]
- Preacher: If the living Summoner has no ability, the Storyteller has the Summoner ability. [outside: jinx]
- Pukka: The Summoner may summon a Pukka on the 2nd night instead of the 3rd. [outside: jinx]
- Zombuul: If the Summoner summons a dead player into the Zombuul, the Zombuul has already "died once". [outside: jinx]
