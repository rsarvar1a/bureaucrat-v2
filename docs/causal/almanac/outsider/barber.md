---
id: barber
name: Barber
type: outsider
ability: "If you die, a Demon chosen by the Storyteller may at that moment choose 2 players, neither of them another Demon: those 2 swap characters, keep their alignments, and are each told their new character."
flags: []
outside: [alignment, night-order, storyteller, win, other]
trigger: "its holder's death"
sheet: reminder
---

# Barber

## Official ability

> If you died today or tonight, the Demon may choose 2 players (not another Demon) to swap characters.

## Formal ability

> If you die, a Demon chosen by the Storyteller may at that moment choose 2 players, neither of them another Demon: those 2 swap characters, keep their alignments, and are each told their new character.

- **"If you die ... at that moment"**: "died today or tonight" is a death trigger, resolved in the tick of the death, by day or at night (P11, R78: "Barber swap has to occur in the exact tick that the Barber is killed"); a player who dies and then becomes the Barber does not set it off.
- **"a Demon chosen by the Storyteller"**: with more than one living Demon the Storyteller picks which.
- **"neither of them another Demon"**: the choosing Demon may choose themself.
- **"keep their alignments, and are each told"**: the almanac's rulings on the swap.

## Instance

- Flags: none.
- On the Demon's choice of p and q: `Change(p, character(q))` and `Change(q, character(p))`, together; `Tell` each their new character.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath`, protocol at that tick | `Wake(Demon)`; `Tell(Demon, "the Barber selected you")`; `Ask` two players or none; `Choose`. | If p and q were chosen: `Change(p, character(q))`, `Change(q, character(p))`; `Tell(p, "you are …")`, `Tell(q, "you are …")`. Alignments unchanged. |

## Experiential

The holder is shown nothing. The Demon, at the Barber's death: shown that the Barber selected them, answers no or two different players at the table (alive or dead, themself allowed, no other Demon). The almanac does not say what happens if the Barber was droisoned when they died; by P1 the Demon is still woken and chooses, and by P3 nobody swaps.

## Almanac

1. The swapped players keep their alignments, and each is told the character they become. [E5; outside: alignment]
2. The Demon may choose not to swap. [domain of the `Ask`]
3. A player who becomes a new character has its ability afresh, including a "you start knowing" ability and a once-per-game ability the character's former player had used. [E5, E2; theory 2.3: `spent` and `Met` belong to the instance]
4. With more than one living Demon, the Storyteller chooses which one makes the swap. [E6; outside: storyteller]
5. The Demon may choose themself. [domain of the `Ask`]
6. The Demon may not choose another Demon player. [domain of the `Ask`]
7. If a player dies and then becomes the Barber, no swap is offered that night: the trigger belongs to the instance that was there at the death. [E3, P2]
8. On the night of the death the Demon is woken, shown that the Barber selected them, and answers; each swapped player is then woken in turn and shown their new character. [outside: night-order]
9. Swapping an alive Oracle with the dead Barber leaves an alive Barber and a dead Oracle: being alive stays with the player. [E5: `Change` does not touch `alive`]
10. A Demon who swaps themself with a Minion becomes that Minion and stays evil; the Minion becomes the Demon. [E5; outside: alignment]
11. A Demon who swaps themself with a dead Sweetheart leaves a dead Demon; the game goes on only if another Demon lives. [outside: win]

## Outside the theory

- **alignment**: alignment kept across a character change.
- **night-order**: when the Demon and the swapped players are woken.
- **storyteller**: which Demon chooses.
- **win**: the game ending when the only Demon is dead.
- **other**: a death trigger whose protocol waits until night and is addressed to another player.
