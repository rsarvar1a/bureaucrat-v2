---
id: pixie
name: Pixie
type: townsfolk
ability: "On your first night, you are told 1 in-play Townsfolk character. When the player who then had it dies, if the Storyteller judges you have been mad that you are that character, you gain its ability, semi-bound to this one. You are not told."
flags: []
outside: [madness, storyteller, night-order, other]
---

# Pixie

## Official ability

> You start knowing 1 in-play Townsfolk. If you were mad that you were this character, you gain their ability when they die.

## Formal ability

> On your first night, you are told 1 in-play Townsfolk character. When the player who then had it dies, if the Storyteller judges you have been mad that you are that character, you gain its ability, semi-bound to this one. You are not told.

- **"On your first night"**: "start knowing" is one telling, given once.
- **"the player who then had it"**: the almanac ties the gain to the death of that player, and the ability gained to the character told, even if the player has changed character since.
- **"the Storyteller judges"**: who decides whether the madness was enough.
- **"semi-bound to this one"**: "gain" (R4); the almanac does not say more.
- **"You are not told"**: neither the death nor the gain is shown.

## Instance

- Flags: none. Compound (A13): one delegate, made if x functions when it is made.
- The delegate, at the first-night call: the Storyteller chooses a player q who is an in-play Townsfolk; `field mark(q, mad)`. It notes the character g the Pixie is told there: `character(q)` if x functions there, any Townsfolk otherwise, in play or not.
- On the death of the marked player, if the Storyteller judges the Pixie was mad: `new y [g, holder(x), x, semi]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` (given at the first-night call) | `Wake`; `Tell` a Townsfolk character g. | None. Truth (P4): g is the character of the player marked. |
| the delegate's, at the same call | The Storyteller chooses an in-play Townsfolk q. | `field mark(q, mad)`; g is noted. Whether or not x functions there. |
| death of q | None. | If the Storyteller judges holder(x) has been mad that they are g: `new y [g, holder(x), x, semi]`. |

## Experiential

On the first night it has the ability: woken, shown one Townsfolk character on the script. Nothing more from this ability. If it gains g, or appears to: the experiential of g, for as long as an instance or phantom of g presents.

## Almanac

1. The Storyteller chooses which in-play Townsfolk; the Pixie is told the character and not the player. [E6, P4; outside: storyteller]
2. The telling is given when the Pixie is called during the first night, or during the night the Pixie is created if that is later. [S4; outside: night-order]
3. Whether the Pixie has been mad that they are that character is the Storyteller's judgement, over anything from one day's claim to a claim kept all game. [outside: madness, storyteller]
4. No event is addressed to the Pixie when the Townsfolk dies or when the ability is gained; they find out only through the gained ability's own occasions. [theory 8, P1]
5. If the marked player changes character and then dies, the Pixie gains the ability of the character told, not of the new character. [outside: other]
6. The gained ability is called when that Townsfolk would be called. [outside: night-order]
7. A Pixie who was not mad when the Townsfolk dies gains nothing. [outside: madness]
8. A Pixie who is not functional at the call may be told a Townsfolk that is not in play. [P4] If it functioned when made, a Townsfolk in play is marked all the same and the character told is the one noted: when the marked player dies, a Pixie who functions then and was mad about the character told gains that ability, in play or not. [A13, R65]
9. A Pixie who did not function when made has no player marked and gains nothing, sober or not. [A13, R64] For such a Pixie the Storyteller may pick a death (a player bluffing as that character) and from then on treat the Pixie as having the ability: it presents and has no effect. [P3, L5a, R9]

## Outside the theory

- **madness**: having been mad about being a character, judged over past days.
- **storyteller**: which Townsfolk; whether the madness was enough.
- **night-order**: the first-night call; when the gained ability is called.
- **other**: a mark on a player that outlasts their character, and an occasion opened by another player's death.
