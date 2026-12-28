---
id: klutz
name: Klutz
type: outsider
ability: "When you learn that you have died, you must publicly choose 1 alive player: if they are evil, your team loses."
flags: [public]
outside: [public, win, alignment, other]
trigger: "its holder learning they have died"
---

# Klutz

## Official ability

> When you learn that you died, publicly choose 1 alive player: if they are evil, your team loses.

## Formal ability

> When you learn that you have died, you must publicly choose 1 alive player: if they are evil, your team loses.

- **"When you learn that you have died"**: the occasion is the public declaration of the death (at the execution, or at dawn), not the death.
- **"you must"**: the almanac makes the choice a duty, not an option.

## Instance

- Flags: `public`.
- On the choice of q: if q is evil, the holder's team loses.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath`, protocol when the death is declared | `Choose` an alive player q, in public. | If q is evil: the game ends and the team of holder(x) loses. |

## Experiential

Nothing private. In public: once declared dead, the holder says they are the Klutz and names any alive player. The almanac does not say what a droisoned Klutz does; by P1 they still choose, and by P3 nothing follows from it.

## Almanac

1. When the Klutz dies they must declare a player; they may take a few minutes and take advice, and the choice is theirs. [outside: public]
2. If the chosen player is evil the game ends at once and good loses; if good, nothing happens. [outside: win, alignment]
3. Choosing is the Klutz's duty and not the Storyteller's to prompt; not choosing on purpose is cheating. The Storyteller privately reminds a player who does not realise. [outside: public]
4. An evil Klutz who chooses an evil player ends the game with good winning. [outside: win, alignment]
5. The Klutz chooses when declared dead: at the execution, or in the morning after a death at night. The ability has no "even if dead", so it can act only as a death trigger judged at the tick before the death, with its protocol held over until the declaration; judged when the choice is made it would be a husk and would not run (A4, A6, P1). [E3, P2; outside: other]

## Outside the theory

- **public**: a choice made in public and a declaration that opens it.
- **win**: a team losing.
- **alignment**: the chosen player being evil.
- **other**: a death trigger whose protocol waits until the holder learns of the death.
