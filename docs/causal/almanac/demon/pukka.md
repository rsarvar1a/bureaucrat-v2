---
id: pukka
name: Pukka
type: demon
ability: "Each night, choose a player: they are poisoned while this ability functions, until they die to it. Then the player you poisoned before them dies, then becomes healthy."
flags: []
outside: [death, protection, night-order, other]
---

# Pukka

## Official ability

> Each night, choose a player: they are poisoned. The previously poisoned player dies then becomes healthy.

## Formal ability

> Each night, choose a player: they are poisoned while this ability functions, until they die to it. Then the player you poisoned before them dies, then becomes healthy.

- **"Each night"**: no asterisk; the Pukka chooses on the first night too.
- **"while this ability functions"**: the poisoning is a field with this ability as its source. It is not in force while the Pukka is droisoned and returns when the Pukka recovers.
- **"until they die to it"**: the poisoning has no dusk expiry. It ends one tick after this ability kills, or tries to kill, the player.
- **"the player you poisoned before them"**: the last player this ability really poisoned and has not yet killed. A choice made while droisoned poisons nobody and is not "previous".
- **"dies, then becomes healthy"**: two ticks (E2), so the player is still poisoned at the tick their death is judged.

## Instance

- Flags: none.
- On the choice of p: `field droison(p) [x, none]`.
- For the player q holding the earlier live field of x: `Die(q)`, then that field expires.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player; `Choose` p. | `field droison(p) [x, none]`. |
| `nightAfterFirst`, just after the choice | None. | For q with an earlier live `droison` field e of x: `Die(q)`; then `Expired(e)`, whether or not q died. |

## Experiential

Each night, the first included: woken, asked for a player, answers any player at the table (themself included, dead players included). Told nothing. A droisoned Pukka is woken and asked the same and is not told that nobody was poisoned.

## Almanac

1. The chosen player is poisoned from the tick of the choice. [P3, A8]
2. On the next night, just after the Pukka chooses again, the earlier poisoned player dies. [outside: death, night-order]
3. The Pukka's occasion runs on the first night. [P1; outside: night-order]
4. If the Pukka is droisoned when choosing, no field is created; that player is not poisoned and is not killed the next night. [P3]
5. If the Pukka chose while functional and is droisoned the next night, the poisoned player does not die and their field is not expired. [P3]
6. That field is out of force while the Pukka is droisoned and in force again when the Pukka is not; the player then dies on the next night the Pukka is functional. [A9, A10, P3]
7. The killed player is still poisoned at the tick their death is judged, so a death trigger of theirs is not functional and what it tells may be false. [E2, E3, P2, P4]
8. If the death is prevented, the field expires all the same. [outside: protection]
9. A poisoned player executed by day has no functional ability then; that night nobody dies to the Pukka, a dead player not dying again. [A5, A6; outside: death]
10. If the Pukka is stopped from waking (the Exorcist), it does not choose, but the earlier poisoned player still dies: the death is not part of the waking. [outside: other]
11. A dead player chosen by the Pukka is poisoned. A deferred effect of that player's death trigger, already judged functional when they died, is not applied if they are poisoned when it falls due (the Moonchild's kill that night): that kill is a call at night, judged there. [P12; Proposition 32]
12. A poisoned player is shown what they would be shown, and it may be false. [P1, P4, R9]

## Outside the theory

- **death**: killing; a dead player cannot die again.
- **protection**: a prevented death, after which the poisoning still ends.
- **night-order**: that the earlier victim dies just after the new choice; that the Pukka acts on the first night.
- **other**: an ability stopped from waking for a night (the Exorcist) while part of its effect still happens; an effect deferred from its occasion to a later time.

## Jinxes

- Summoner: the Summoner may summon a Pukka on the 2nd night instead of the 3rd. [outside: jinx]
