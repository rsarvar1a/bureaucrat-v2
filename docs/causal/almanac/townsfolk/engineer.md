---
id: engineer
name: Engineer
type: townsfolk
ability: "Once per game, at night, choose Minion characters, as many as there are Minions, or 1 Demon character: the Minion players become those Minions, or the Demon player becomes that Demon. The Storyteller chooses who becomes which. A player who already is a chosen character does not change."
flags: [once]
outside: [alignment, setup, storyteller, other, jinx]
---

# Engineer

## Official ability

> Once per game, at night, choose which Minions or which Demon is in play.

## Formal ability

> Once per game, at night, choose Minion characters, as many as there are Minions, or 1 Demon character: the Minion players become those Minions, or the Demon player becomes that Demon. The Storyteller chooses who becomes which. A player who already is a chosen character does not change.

- **"Minion characters … or 1 Demon character"**: one or the other, not both.
- **"as many as there are Minions"**: the number the player count calls for.
- **"become"**: a character change (E5) for each player whose character differs.
- **"The Storyteller chooses who becomes which"**: the holder picks characters, not players.
- **"does not change"**: choosing an in-play character leaves it with the same player.

## Instance

- Flags: `once`.
- On the choice of a set C of Minion characters, or of one Demon character: for each Minion player (or the Demon player) p whose character is not in C, the Storyteller assigns a character c ∈ C that no player has; `Change(p, c)`; `Wake(p)`; `Tell(p, "you are c")`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a set of Minion characters, or one Demon character. | For each player p of that type whose character is not chosen: `Change(p, c)` for a chosen c not in play; `Wake(p)`; `Tell(p, "you are c")`. |

## Experiential

Each night until spent: woken, asked, answers no, or one Demon character on the script, or Minion characters on the script. Told nothing, and not told what changed. After choosing: not woken again. A droisoned Engineer chooses in the same way; nobody changes, and the choice is spent (P3, L11).

## Almanac

1. The choice is of Minion characters or of a Demon character, not both. [experiential]
2. The Demon player stays the Demon and the Minion players stay Minions; the number of evil players is unchanged. [E5; outside: alignment]
3. A chosen character that is already in play stays with the same player: no `Change` happens to them. The Engineer is not told, and the choice is spent. [E5 does not apply, L5, L11]
4. For Minions, the Engineer chooses as many as the player count calls for. [outside: setup]
5. If too many or too few are chosen, the Storyteller changes as many evil players as is fair and feasible. [outside: storyteller]
6. Only characters on the script may be chosen. [experiential]
7. Each player who changed is woken and told their new character. [E5; outside: other]
8. After choosing, the Engineer is not woken again. [L11]
9. A changed player has a fresh instance of the new character; the old one is replaced. [E5]
10. A setup change the replaced character made stays: a Baron changed into a Boomdandy leaves the two extra Outsiders in play. [outside: setup]
11. Which Minion player becomes which chosen Minion is the Storyteller's choice. [E6; outside: storyteller]

## Outside the theory

- **alignment**: that the changed players stay evil.
- **setup**: the number of Minions for the player count; setup changes that outlast their character.
- **storyteller**: who becomes which; what to do with a wrong number of characters.
- **other**: a `Tell` to players who are not the holder, as part of the effect.
- **jinx**: Legion, Summoner.

## Jinxes

- Legion: if Legion is created, all evil players become Legion. If Legion is in play, the Engineer starts knowing this but has no ability. [outside: jinx]
- Summoner: if the living Summoner is removed from play, the Storyteller has the Summoner ability. [outside: jinx]
