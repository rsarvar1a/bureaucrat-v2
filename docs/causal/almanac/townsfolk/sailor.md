---
id: sailor
name: Sailor
type: townsfolk
ability: "Each night, choose an alive player: the Storyteller chooses you or them, and that player is drunk until dusk. While this ability functions, you cannot die."
flags: [standing]
outside: [protection, death, public, storyteller]
---

# Sailor

## Official ability

> Each night, choose an alive player: either you or they are drunk until dusk. You can't die.

## Formal ability

> Each night, choose an alive player: the Storyteller chooses you or them, and that player is drunk until dusk. While this ability functions, you cannot die.

- **"the Storyteller chooses you or them"**: "either you or they": who chooses.
- **"until dusk"**: the expiry, as the official text has it.
- **"While this ability functions, you cannot die"**: a standing state from the moment the ability exists; it lapses while the Sailor is drunk, by their own ability included, and returns when they are sober.

## Instance

- Flags: `standing`.
- On the choice of p: the Storyteller chooses q ∈ {holder(x), p}; `field droison(q) [x, dusk]`.
- Standing: `field protected(holder(x)) [x, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` an alive player; `Choose` p. | The Storyteller chooses q ∈ {holder(x), p}; `field droison(q) [x, dusk]`. |
| `standing` | None. | `field protected(holder(x)) [x, none]`: holder(x) cannot die. |

## Experiential

Each night: woken, asked for a player, answers any alive player (themself included). Told nothing; not told who is drunk.

## Almanac

1. Each night the Sailor chooses a player; one of the two is drunk until dusk. [A7]
2. A Sailor who chooses themself is the drunk one, and cannot-die is not in force until they are sober. The drunkenness is not ended by suspending its own source. [A5, A9, L9, R8; outside: protection]
3. A dead player is not a well-formed answer: the Storyteller asks again. [P1]
4. If the Sailor chooses another player, which of the two is drunk is the Storyteller's choice. [E6; outside: storyteller]
5. A sober Sailor cannot die from the moment the ability exists, before ever being woken. [outside: protection]
6. A sober Sailor who would die at night stays alive. [outside: protection]
7. A sober Sailor who is executed is declared executed and stays alive; no reason is given. [outside: protection, death, public]
8. A drunk Sailor can die, at night or by execution. [A5, A6; outside: protection]

## Outside the theory

- **protection**: "cannot die" as a standing field, and what it stops.
- **death**: an execution that does not kill.
- **public**: what is announced of an execution that fails.
- **storyteller**: which of the two is drunk.

## Jinxes

- Boffin: If the Demon has the Sailor ability and would be the one made drunk by it, only that ability is drunk, not the Demon. Not an official jinx. [R61; outside: jinx]
