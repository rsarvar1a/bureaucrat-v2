---
id: boffin
name: Boffin
type: minion
ability: "While this ability functions, the Demon has the ability of a not-in-play good character the Storyteller chooses, bound to this one, even if the Demon is drunk or poisoned. You and the Demon are each told which."
flags: [standing]
outside: [storyteller, setup, night-order, other, jinx]
---

# Boffin

## Official ability

> The Demon (even if drunk or poisoned) has a not-in-play good character’s ability. You both know which.

## Formal ability

> While this ability functions, the Demon has the ability of a not-in-play good character the Storyteller chooses, bound to this one, even if the Demon is drunk or poisoned. You and the Demon are each told which.

- **"While this ability functions … bound to this one"**: "has" is a standing grant (R3). The Demon's extra ability is gone while the Boffin is dead and dormant while the Boffin is droisoned.
- **"the Storyteller chooses"**: who picks the character.
- **"even if the Demon is drunk or poisoned"**: kept as the official text has it; read as the granted ability ignoring its holder's droison (open question 4).
- **"are each told which"**: "you both know which".
- The almanac does not say what happens if the granted character later comes into play (P6, open question 11).

## Instance

- Flags: `standing`.
- The Storyteller chooses a not-in-play good character g. `new y [g, the Demon, x, bound, ignoresOwnDroison]` (P5).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (called on the first night) | `Wake`; `Tell` g. | `new y [g, the Demon, x, bound, ignoresOwnDroison]`; `Wake(the Demon)`; `Tell(the Demon, "the Boffin selected you", g)`. |

## Experiential

Boffin: on the first night, woken (with the Demon or apart) and shown one Townsfolk or Outsider on the script. Nothing after.

Demon: shown the same once, and from then on has the experiential of g as well as their own.

## Almanac

1. While the Boffin is alive, the Demon has one Townsfolk or Outsider ability. [R3, A2]
2. A droisoned Demon keeps this ability. [A5, `ignoresOwnDroison`]
3. While the Boffin is droisoned the Demon does not have it, and has it again after. [R3, A5, L4]
4. A dead Demon whose granted ability works when dead keeps it. [A4]
5. A newly created Demon has an ability from the Boffin, which may be a different one. [P5a]
6. With several Demons alive, only one alive Demon has an ability from the Boffin. [outside: storyteller]
7. A granted ability that changes the setup changes it during setup. [outside: setup]
8. Both the Demon and the Boffin are told which ability; the Storyteller may wake them together or apart. [P5, theory 9.1]
9. The character may be one of the Demon's three bluffs. [the selection needs only a not-in-play good character]
10. The Demon is also woken when that character would be. [outside: night-order]
11. On a night the Boffin is droisoned, the Demon is not woken for the granted ability. [A6: held down from afar, it does not present; R9]
12. A granted ability that would make its holder drunk or poisoned (the Sailor's) droisons only the Demon's granted ability, not the Demon. [R61: kept as a jinx with the Sailor, below, and not as a rule. By the theory alone the Demon is drunk (A8) and the gift, which ignores its holder's drunkenness, is not (A5)]
13. The Demon is treated as having the granted ability in full beside their own (an Imp with the Virgin ability executes its Townsfolk nominator). [A6]
14. When a Demon holding a works-when-dead ability dies and another player becomes the Demon, the dead one keeps theirs. [A4; outside: other]
15. If the Boffin's ability is removed (the Preacher's "has no ability"), the Demon's extra ability is gone for good; when the Boffin's ability returns, the Demon is given one chosen afresh, and both are told. [A11, P5d, L40; Propositions 42, 43]

## Outside the theory

- **storyteller**: the choice of character, and which Demon holds the grant when there are several.
- **setup**: a granted setup ability; the grant being in place before the first night.
- **night-order**: when the Demon is called for the granted ability.
- **other**: "the Demon" as a holder that is read again when the Demon changes; droison aimed at one ability of a player rather than at the player.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Alchemist: If the Alchemist has the Boffin ability, the Alchemist does not learn what ability the Demon has. [theory 9.1; outside: jinx]
- Cult Leader: If the Demon has the Cult Leader ability, they can't turn good due to this ability. [outside: jinx]
- Drunk: The Demon cannot have the Drunk ability. [outside: jinx]
- Goon: If the Demon has the Goon ability, they can't turn good due to this ability. [outside: jinx]
- Heretic: The Demon cannot have the Heretic ability. [outside: jinx]
- Ogre: The Demon cannot have the Ogre ability. [outside: jinx]
- Politician: The Demon cannot have the Politician ability. [outside: jinx]
- Village Idiot: If there is a spare token, the Boffin can give the Demon the Village Idiot ability. [outside: jinx]
- Sailor: If the Demon has the Sailor ability and would be the one made drunk by it, only that ability is drunk, not the Demon. Not an official jinx: the almanac says it as a ruling of the Boffin's. [R61; outside: jinx]
