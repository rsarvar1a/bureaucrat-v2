---
id: revolutionary
name: Revolutionary
type: fabled
ability: "The Storyteller publicly names 2 neighbouring players: they are the same alignment, and all players know this. Once per game, the Storyteller may choose 1 of them to register, that once, as a different character, alignment or both."
flags: [once, setup, public]
outside: [fabled, seating, alignment, setup, registration, storyteller, public, other]
---

# Revolutionary

## Official ability

> 2 neighboring players are known to be the same alignment. Once per game, 1 of them registers falsely.

## Formal ability

> The Storyteller publicly names 2 neighbouring players: they are the same alignment, and all players know this. Once per game, the Storyteller may choose 1 of them to register, that once, as a different character, alignment or both.

- **"publicly names 2 neighbouring players"**: the almanac: declared during setup, before the bag is passed.
- **"they are the same alignment"**: a standing state; the almanac makes it hold through setup and through later alignment changes.
- **"the Storyteller may choose … that once"**: "once per game, 1 of them registers falsely": who, when and as what are the Storyteller's choices; the official text gives the false registration no duration beyond the one use.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `once`, `setup`, `public`.
- Standing: `alignment(p1) = alignment(p2)` for the two named players.
- Once, at the Storyteller's choice, for one of them: `field registersAs(p, c or alignment) [x, that one reading]`; then `spent(x)`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | `Tell(all, "the Revolutionary is in play; these two players are Revolutionaries")`. One draws a token; the Storyteller chooses a token of the same alignment from the bag for the other; then the other players draw. | The two start with the same alignment. |
| once, when an ability reads one of the two, if the Storyteller chooses | None. | That player registers as a different character, alignment or both. `spent(x)`. |
| `standing` | None. | An effect that would change the alignment of one of the two either does nothing or changes both; the Storyteller chooses. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. All players are told in public who the two are. Neither is told when the false registration is used. The Storyteller may wake both of them when only one is due to wake, so one may see the other's ask and tell.

## Almanac

1. The two named players sit next to each other and are the same alignment, and every player knows both facts. [outside: seating, alignment, public]
2. During setup one of them draws from the bag; the Storyteller then chooses a token of the same alignment from the bag for the other, before anyone else draws. [outside: setup]
3. Once per game the Storyteller may make either of them register as a different character, a different alignment, or both. [E6; outside: registration, storyteller]
4. After that use the ability to register falsely is gone for the game. [theory 2.3 (`spent`), E1]
5. If an ability would change the alignment of one of them, the Storyteller chooses: it has no effect, or both change. [E6; outside: alignment, storyteller]
6. The Storyteller may wake both at night when only one is due to wake. The second then observes protocol events addressed to the first, which the theory's `Observes` does not allow for. [outside: other]
7. The Revolutionary is in play only if both players consent, asked before the game. [outside: fabled]
8. Being a Revolutionary does not change a player's character. [theory 2.1; E5 does not apply]
9. Example: the first draws the Poisoner and the second is given the Imp: same alignment, any characters. [outside: setup, alignment]
10. Example: the first has the Monk and the second the Empath. [outside: setup]

## Outside the theory

- **fabled**: a Storyteller-held ability naming two players by consent.
- **seating**: neighbouring players.
- **alignment**: two players held to the same alignment, at setup and after.
- **setup**: the second token chosen by the Storyteller.
- **registration**: registering falsely, once.
- **storyteller**: when to use the false registration, and how an alignment change is resolved.
- **public**: all players knowing the pair.
- **other**: a second player present at another's waking.
