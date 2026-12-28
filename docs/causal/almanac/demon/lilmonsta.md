---
id: lilmonsta
name: Lil' Monsta
type: demon
ability: "No player is Lil' Monsta. Each night, the Minions together choose a player, or the Storyteller chooses if they cannot agree: until the next choice that player registers as the Demon and keeps their own character and alignment. Each night except the first, the Storyteller may choose a player: they die. [+1 Minion]"
flags: [setup]
outside: [fabled, registration, alignment, win, setup, night-order, death, storyteller, other]
---

# Lil' Monsta

## Official ability

> Each night, Minions choose who babysits Lil' Monsta & "is the Demon". Each night*, a player might die. [+1 Minion]

## Formal ability

> No player is Lil' Monsta. Each night, the Minions together choose a player, or the Storyteller chooses if they cannot agree: until the next choice that player registers as the Demon and keeps their own character and alignment. Each night except the first, the Storyteller may choose a player: they die. [+1 Minion]

- **"No player is Lil' Monsta"**: the ability has no holder, so nothing can make it droisoned and no death makes it a husk.
- **"the Minions together choose … or the Storyteller chooses"**: who chooses, and who settles a disagreement.
- **"until the next choice"**: the babysitting lasts from one night's choice to the next.
- **"registers as the Demon and keeps their own character and alignment"**: what "is the Demon" means. The babysitter's token and ability do not change (no E5).
- **"the Storyteller may choose a player: they die"**: "might die", with who chooses.

## Instance

- Flags: `setup`.
- One instance x with no holder; `source(x)` is no player's token.
- On the choice of p: `field registersAs(p, Demon) [x, next choice]`.
- Each night except the first, the Storyteller may choose q: `Die(q)`.
- Setup: the Lil' Monsta token is removed and a Minion token added.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake` all Minions together; `Ask` a player; `Choose` p (the Storyteller, if they do not agree). Then `Wake(p)`; `Tell(p, "you are Lil' Monsta")`. | `field registersAs(p, Demon) [x, next choice]`, replacing the last. |
| `nightAfterFirst`, after the choice | None. | The Storyteller may choose q: `Die(q)`. |

## Experiential

Addressed to the Minions, not to a holder. Each night: every Minion is woken together and asked for one player; they answer any player at the table (a Minion or not, alive or dead). The chosen player is then woken and shown "you are" and the Lil' Monsta token. A droisoned Minion is woken and takes part as the others do; the ability itself has no holder to be droisoned.

## Almanac

1. All Minions wake together each night and settle on one player; if they do not agree, the Storyteller chooses. [E6; outside: storyteller]
2. The chosen player registers as the Demon to every ability that asks. [outside: registration]
3. Good wins if the babysitter dies. [outside: win]
4. A good player who babysits registers as the Demon and stays good. [outside: registration, alignment]
5. If a dead player is chosen to babysit, the game ends: the Demon is dead. [outside: win]
6. A Minion who babysits keeps their Minion ability: `character` is unchanged and their printed instance is not replaced. [E5 does not apply]
7. The ability has no holder, so `Droisoned(holder(x))` is never true and x is never suspended. [A5; outside: fabled]
8. Setup: the Lil' Monsta token is removed and one Minion token added. [outside: setup]
9. On the first night the Minion Info and Demon Info steps are skipped. [outside: night-order]
10. Each night except the first, after the choice, the Storyteller may choose a player to die. [E6; outside: death, storyteller]
11. The babysitter can change from night to night. [field expiry at the next choice; A7]

## Outside the theory

- **fabled**: an ability with no player holder that is still a Demon in play.
- **registration**: "is the Demon": registering as the Demon without the character.
- **alignment**: a good babysitter stays good.
- **win**: the babysitter's death ends the game for good.
- **setup**: +1 Minion; the Demon token is not dealt.
- **night-order**: skipping Minion Info and Demon Info; kill after the choice.
- **death**: the night kill.
- **storyteller**: "might die"; breaking a disagreement.
- **other**: a protocol addressed to a group of players who must answer together.

## Jinxes

- Hatter: if the Hatter dies and the Demon chooses Lil' Monsta, they also choose a Minion to become. [outside: jinx]
- Magician: if the Magician is alive, the Storyteller chooses which Minion babysits. [outside: jinx]
- Marionette: a Marionette that would be in play enters play after the Demon and must start as their neighbour. [outside: jinx]
- Poppy Grower: if Lil' Monsta and the Poppy Grower are alive, Minions wake one by one until one chooses to take the token. [outside: jinx]
- Psychopath: a Psychopath babysitting Lil' Monsta dies when executed. [outside: jinx]
- Scarlet Woman: if Lil' Monsta dies with 5 or more players alive, the Scarlet Woman babysits for the rest of the game. [outside: jinx]
- Vizier: a Vizier babysitting Lil' Monsta dies when executed. [outside: jinx]
