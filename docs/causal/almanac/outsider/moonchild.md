---
id: moonchild
name: Moonchild
type: outsider
ability: "When you learn that you have died, you must publicly choose 1 alive player. If they are good when you choose, they die tonight, unless you are drunk or poisoned tonight."
flags: [public]
outside: [public, death, alignment, protection, other]
trigger: "its holder learning they have died"
---

# Moonchild

## Official ability

> When you learn that you died, publicly choose 1 alive player. Tonight, if it was a good player, they die.

## Formal ability

> When you learn that you have died, you must publicly choose 1 alive player. If they are good when you choose, they die tonight, unless you are drunk or poisoned tonight.

- **"When you learn that you have died"**: the occasion is the public declaration of the death, not the death.
- **"good when you choose"**: the almanac reads the target's alignment at the choice.
- **"unless you are drunk or poisoned tonight"**: the almanac judges the kill by the Moonchild's state at night, not at the choice.

## Instance

- Flags: `public`.
- On the choice of q: if q is good, mark q. That night: `Die(q)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath`, protocol when the death is declared | `Choose` an alive player q, in public. | If q is good at this tick: q is marked. |
| `night`, the night that follows | None. | `Die(q)` for the marked q, judged by the holder's droison at this tick. |

## Experiential

Nothing private. In public: once declared dead, the holder names any alive player. A droisoned Moonchild chooses in the same way (P1); whether the player dies depends on the night.

## Almanac

1. The Moonchild must choose within a minute or two of learning they are dead, at an execution or at dawn; they may take advice. [outside: public]
2. If the chosen player is good they die that night; if evil, nothing happens. [outside: death, alignment]
3. The Storyteller plays along with an evil player who bluffs as the Moonchild and pretends to choose. [outside: public]
4. Choosing is the Moonchild's duty and not the Storyteller's to prompt; not choosing on purpose is cheating. The Storyteller privately reminds a player who does not realise. [outside: public]
5. A Moonchild droisoned at the choice and sober at night kills; one sober at the choice and droisoned at night does not. The choice is protocol; the kill is a call at the Moonchild's place on the sheet, judged there, and the ability works when dead for it. [P12, V5, L27; Proposition 32]
6. The target's alignment is read at the choice: a Goon who was good when chosen dies whatever their alignment at night. [R1]
7. A Moonchild who is executed and does not die does not choose. [E3: no death; outside: protection]
8. A Moonchild who dies, is returned to life and dies again chooses again. [E4: a fresh instance]
9. A Moonchild who chooses an evil player (the Assassin) kills nobody. [outside: alignment]

## Outside the theory

- **public**: a choice made in public and a declaration that opens it.
- **death**: a kill at night.
- **alignment**: the chosen player being good.
- **protection**: an execution that does not kill.
- **other**: a death trigger whose protocol waits until the holder learns of the death, and an effect judged at a later time than its choice.
