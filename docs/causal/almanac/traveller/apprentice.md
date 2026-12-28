---
id: apprentice
name: Apprentice
type: traveller
ability: "On your first night, the Storyteller chooses a Townsfolk character on the script if you are good, or a Minion character on the script if you are evil: you are told which and gain its ability, semi-bound to this one."
flags: []
outside: [alignment, storyteller, night-order, travellers, win, protection]
---

# Apprentice

## Official ability

> On your 1st night, you gain a Townsfolk ability (if good), or a Minion ability (if evil).

## Formal ability

> On your first night, the Storyteller chooses a Townsfolk character on the script if you are good, or a Minion character on the script if you are evil: you are told which and gain its ability, semi-bound to this one.

- **"On your first night"**: the first night after the Apprentice enters play, not the first night of the game.
- **"the Storyteller chooses"**: the official text does not say who picks the ability.
- **"on the script"**: only abilities on the character sheet may be gained.
- **"semi-bound to this one"**: a gain (R4): the ability lasts while the Apprentice ability exists. The Apprentice does not become the character.

## Instance

- Flags: none.
- On the Storyteller's choice of c: `new y [c, holder(x), x, semi]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `firstNight` (the holder's first night in play) | The Storyteller chooses c. `Wake`; `Tell(holder(x), "you are c")`. | `new y [c, holder(x), x, semi]`. |

## Experiential

On their first night in play: woken and shown one character token, a Townsfolk or a Minion on the script. From then on: the experiential of that character, for as long as an instance or phantom of it presents. A droisoned Apprentice is shown the same and gains nothing real (P3, R11).

## Almanac

1. A good Apprentice gains a Townsfolk ability and an evil Apprentice a Minion ability; the Storyteller chooses which. [E6; outside: alignment, storyteller]
2. The Apprentice has the gained ability until they die: a dead holder's instance is a husk. The almanac makes no exception for a gained ability that works when dead. [A4]
3. The Apprentice is told on their first night in play and acts that night if the gained character would. [outside: night-order]
4. Only a character on the script may be chosen. [domain of the choice]
5. A gained ability that acts only on the first night of the game acts on the Apprentice's first night instead: the new instance's start runs when it is created. [E2, P1, P2]
6. The Apprentice does not become the gained character: `character(holder(x))` stays Apprentice. [E5 does not apply]
7. Being a Traveller still, the Apprentice is exiled and not executed, and does not count among the alive players when checking whether evil wins with two players alive. [outside: travellers, win]
8. An ability that detects characters finds the Apprentice: a Gambler who guesses the gained character is wrong and dies. [theory 2.1]
9. The Storyteller may choose an in-play character but will usually choose one not in play. [outside: storyteller]
10. An Apprentice with the Fool ability who is exiled does not die: abilities cannot affect the exile process, but the death that follows a decided exile can be prevented. [outside: travellers, protection]

## Outside the theory

- **alignment**: good or evil deciding the type of the ability.
- **storyteller**: the choice of ability.
- **night-order**: acting on the night of the gain.
- **travellers**: exile, and what abilities may touch in it.
- **win**: who counts as an alive player for the last-two check.
- **protection**: the Fool example.
