---
id: assassin
name: Assassin
type: minion
ability: "Once per game, at night except the first, choose a player: they die, even if something would stop them dying."
flags: [once]
outside: [death, protection, alignment]
---

# Assassin

## Official ability

> Once per game, at night*, choose a player: they die, even if for some reason they could not.

## Formal ability

> Once per game, at night except the first, choose a player: they die, even if something would stop them dying.

- **"at night except the first"**: the asterisk, written out.
- **"even if something would stop them dying"**: "even if for some reason they could not": the death overrides every protection.

## Instance

- Flags: `once`.
- On the choice of p: `Die(p)`, not preventable.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst`, until spent | `Wake`; `Ask` "use your ability?"; `Choose` no, or a player p. | `Die(p)`, overriding protection. |

## Experiential

Each night except the first, until spent: woken, asked, answers no or any player at the table. Told nothing. After choosing a player, never woken again.

## Almanac

1. Once per game, at night, the Assassin chooses a player and that player dies, whatever protects them. [outside: death, protection]
2. Droison affects the Assassin as it does any ability: a droisoned Assassin's choice kills nobody. [P3]
3. Having chosen a player, working or not, the Assassin has no ability and is not woken again. [L11]
4. Each night except the first, until then, the Assassin is woken and may decline. [P1]
5. Abilities that would keep the player alive (the Fool's, the Tea Lady's) do not. [outside: protection]
6. A Goon the Assassin chooses dies and turns evil. A Goon chosen by a droisoned Assassin lives and still turns evil: the choice is made either way, and the Goon answers to being chosen. [P1, P3; outside: alignment]

## Outside the theory

- **death**: killing at night.
- **protection**: a death that nothing prevents.
- **alignment**: the Goon turning evil on being chosen.
