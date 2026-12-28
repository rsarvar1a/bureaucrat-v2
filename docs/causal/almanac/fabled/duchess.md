---
id: duchess
name: Duchess
type: fabled
ability: "Each day, players may publicly choose to visit the Duchess. Each night except the first, if exactly 3 visited that day, each visitor is told how many of the 3 are evil, 0 to 3; but the Storyteller chooses 1 visitor, who is told a different number instead."
flags: [public]
outside: [fabled, public, alignment, false-info, storyteller, night-order]
---

# Duchess

## Official ability

> Each day, 3 players may choose to visit you. At night*, each visitor learns how many visitors are evil, but 1 gets false info.

## Formal ability

> Each day, players may publicly choose to visit the Duchess. Each night except the first, if exactly 3 visited that day, each visitor is told how many of the 3 are evil, 0 to 3; but the Storyteller chooses 1 visitor, who is told a different number instead.

- **"if exactly 3 visited that day"**: the almanac: with more or fewer than 3 the Duchess does not act that night.
- **"how many of the 3 are evil, 0 to 3"**: the count includes the visitor told, and the domain is stated.
- **"the Storyteller chooses 1 visitor, who is told a different number"**: "1 gets false info": who it is, is the Storyteller's choice, and false means any number but the count.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `public`.
- By day, if exactly 3 players volunteer: `field visitor(p) [x, after tonight's telling]` for each, one of them chosen by the Storyteller as `falseInfo`.
- Creates no instance and no droison field.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day` | Players volunteer in public. | If exactly 3: they are marked, and the Storyteller chooses which one is `falseInfo`. |
| `nightAfterFirst`, if 3 are marked | For each marked p in turn: `Wake(p)`; show "this character selected you" and the Duchess; `Tell(p, n)`, n ∈ {0, 1, 2, 3}. | None. Truth (P4): for a visitor, n is the number of the 3 who are evil; for the `falseInfo` player, n is any other number. |

## Experiential

Each visitor, on a night after 3 have visited: woken, shown that the Duchess selected them, shown a number of fingers from 0 to 3. The three are indistinguishable in form: the one given false information is not told so. The holder is the Storyteller, never droisoned, so a visitor's own drunkenness or poisoning changes nothing about what the Duchess tells them (A5).

## Almanac

1. Each visitor is told how many of the three visitors are evil, themself included. [P4; outside: alignment]
2. One visitor, of the Storyteller's choice, is told a number that is not the count. [E6; outside: false-info, storyteller]
3. Visiting does not affect the visitor's own ability: no droison field is created, and their own information is not made false. [A8]
4. The players decide among themselves who visits; if exactly three do not volunteer, nobody is marked and the Duchess does not act that night. [outside: public]
5. The visitors are woken one at a time on each night except the first. [outside: night-order]
6. The Storyteller may remove the Duchess at any time, saying so in public. [A2, A3; outside: fabled]
7. Example: Soldier, Pacifist and Sage visit (no evil): two are told 0 and one is told 1. [P4; outside: false-info]
8. Example: Mutant, Butler and Po visit (one evil): two are told 1 and one is told 2; the evil visitor may be among those told the truth. [P4; outside: false-info]
9. Example: Mastermind, Imp and Minstrel visit (two evil): two are told 2 and one, here the Imp, is told 1. [P4; outside: false-info]

## Outside the theory

- **fabled**: an ability held by the Storyteller whose protocol is addressed to other players.
- **public**: volunteering by day.
- **alignment**: evil.
- **false-info**: one telling false by rule.
- **storyteller**: which visitor is told falsely, and what.
- **night-order**: when the visitors are woken.
