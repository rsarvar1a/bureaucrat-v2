---
id: monk
name: Monk
type: townsfolk
ability: "Each night except the first, choose a player other than yourself: until dawn, the Demon's ability cannot kill or otherwise harm them."
flags: []
outside: [protection, death, voting, public, jinx]
---

# Monk

## Official ability

> Each night*, choose a player (not yourself): they are safe from the Demon tonight.

## Formal ability

> Each night except the first, choose a player other than yourself: until dawn, the Demon's ability cannot kill or otherwise harm them.

- **"Each night except the first"**: the asterisk, written out.
- **"until dawn"**: "tonight".
- **"the Demon's ability cannot kill or otherwise harm them"**: "safe from the Demon" covers every harmful effect of the Demon's ability, not only death, and nothing the Demon does as a player (nominating).

## Instance

- Flags: none.
- On the choice of p: `field safeFromDemon(p) [x, dawn]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` a player other than the holder; `Choose` p. | `field safeFromDemon(p) [x, dawn]`. |

## Experiential

Each night except the first: woken, asked for a player, answers any player at the table except themself (a point at themself is refused and asked again). Told nothing. A droisoned Monk chooses in the same way and nobody is protected (P3).

## Almanac

1. The domain of the ask is every player except the holder. [experiential]
2. If the Demon attacks the protected player, that player does not die. [outside: protection]
3. The Demon does not get to attack another player: its occasion for the night has been met. [P1; outside: protection]
4. The protection does not stop an execution, including one the Demon nominated for. [outside: protection, voting]
5. The protection ends at dawn. [A7; outside: protection]
6. The protection stops every harmful effect of the Demon's ability on that player, such as poisoning them or turning them evil. [outside: protection]
7. A protected Mayor attacked by the Imp does not die, and the Mayor's ability does not move the death to another player. [outside: protection, death]
8. A protected Imp who chooses themself does not die, and no Minion becomes the Imp. [outside: protection, death]
9. At dawn the Storyteller declares that nobody died and does not say why. [outside: public]

## Outside the theory

- **protection**: "safe from the Demon": a field that stops another instance's effect on its target, a droison field included, which A8 has no way to exclude.
- **death**: a death that is prevented, and what depends on it (the Mayor, the Imp's passing).
- **voting**: execution is not stopped.
- **public**: the dawn announcement.
- **jinx**: Leviathan, Riot.

## Jinxes

- Leviathan: if the Leviathan nominates and executes the Monk-protected player, good wins. [outside: jinx]
- Riot: if Riot nominates and executes the Monk-protected player, good wins. [outside: jinx]
