---
id: tor
name: Tor
type: loric
ability: "Players are not told their character or alignment, and the Minions and Demon are not told each other. Abilities work as normal. When a player dies, they are told their character and alignment, truthfully even if they are drunk or poisoned."
flags: [setup, standing]
outside: [fabled, setup, alignment, night-order, public, death, other]
trigger: "any death"
sheet: reminder
---

# Tor

## Official ability

> Players don't know their character or alignment. They learn them when they die.

## Formal ability

> Players are not told their character or alignment, and the Minions and Demon are not told each other. Abilities work as normal. When a player dies, they are told their character and alignment, truthfully even if they are drunk or poisoned.

- **"the Minions and Demon are not told each other"**: the almanac: the Minion and Demon information steps are skipped.
- **"Abilities work as normal"**: the almanac: players are woken and prompted without knowing why.
- **"truthfully even if they are drunk or poisoned"**: the almanac; it follows from the holder being the Storyteller.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `setup`, `standing`.
- Creates no instance and no field. At setup the Storyteller draws the tokens and places them; no player sees their own.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | The Storyteller draws each token from the bag and places it in the Grimoire in order. No player is shown one. | `character(p,0)` is set by the draw. |
| `firstNight` | The Minion information and Demon information steps do not happen. | None. |
| `onDeath` of any player p | By day: `Tell(p, character and alignment)` in private. At night: `Wake(p)`; `Tell(p, "you are" a character; "you are" good or evil)`. | None. Truth (P4): the character is `character(p)` and the alignment is p's. |

## Experiential

Every player: shown the experiential of their own character without being told which character it is: woken, asked and told in that character's form, working or not (R9, R12). On dying: told one character on the script and good or evil. The holder is the Storyteller, never droisoned, so this telling is true whatever the dying player's state (A5, P4).

## Almanac

1. No player knows which character they are; nobody draws a token. The Storyteller draws them and places them in the Grimoire in order. [outside: setup, other]
2. Abilities work as normal: an instance presents and functions without its holder knowing what it is, and its occasions run in full. [P1, P3, A6]
3. When a player dies they are told their character and alignment, by day in private, at night by being woken. [P4; outside: alignment, night-order]
4. That telling is correct even if the player is drunk or poisoned: it is a `Tell` of the Tor instance, whose holder is the Storyteller, so the player's droison does not suspend it. [A5, P4]
5. The Demon and the Minions do not learn each other; the first-night information steps are skipped. [outside: night-order]
6. Example: one player is woken each night and shown a thumbs up, two others are woken each night and asked for a player; none knows why. [P1, L5]
7. Example: an executed player is told she was the good Monk. [P4]
8. Example: a player who guesses they are the Slayer says so in public and chooses a player; they are the Slayer and the player was the Demon, so that player dies. An effect needs the instance to be functional, not its holder to know of it. [P3; outside: public, death]

## Outside the theory

- **fabled**: a Storyteller-held ability that tells every player something at their death.
- **setup**: the Storyteller drawing the tokens.
- **alignment**: telling a player their alignment.
- **night-order**: skipping the Minion and Demon information; when a player who died at night is woken.
- **public**: a public ability used on a guess.
- **death**: the Slayer example.
- **other**: a player not knowing their own character: the theory defines views, not what a player knows of their token.
