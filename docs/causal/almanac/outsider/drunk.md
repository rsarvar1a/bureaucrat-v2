---
id: drunk
name: Drunk
type: outsider
ability: "You are shown a Townsfolk character that is not yours and are never told you are the Drunk. You are woken, asked and told as that Townsfolk would be, but you do not have its ability and what you are told may be false. [A Townsfolk token goes in the bag in place of the Drunk's]"
flags: [setup, standing]
outside: [setup, storyteller, protection, other]
---

# Drunk

## Official ability

> You do not know you are the Drunk. You think you are a Townsfolk character, but you are not.

## Formal ability

> You are shown a Townsfolk character that is not yours and are never told you are the Drunk. You are woken, asked and told as that Townsfolk would be, but you do not have its ability and what you are told may be false. [A Townsfolk token goes in the bag in place of the Drunk's]

- **"shown a Townsfolk character that is not yours"**: "you think you are a Townsfolk character": the token the player sees differs from `character(p)`.
- **"woken, asked and told as that Townsfolk would be"**: the Drunk has that Townsfolk's experiential and none of its effect.
- **"A Townsfolk token goes in the bag"**: the almanac's setup, which the official text leaves unsaid.

## Instance

- Flags: `setup`, `standing`.
- Setup: the Storyteller chooses a Townsfolk c not otherwise in play; `shown(holder(x)) = c`.
- `new y [c, holder(x), x, semi, phantom]`, not lapsing (theory Y1, Y5): the Drunk only appears to have c.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | The Drunk token stays out of the bag and a Townsfolk token c goes in. The player who draws c is the Drunk. | `character(p) = Drunk`, `shown(p) = c`. |
| those of c | The protocol of c, addressed to holder(x). | None. |

## Experiential

The experiential of the shown Townsfolk c, whole: its wakes, its asks with their domains, its tells with theirs. Nothing ever shows the holder the Drunk token. The almanac does not say what changes if the Drunk is also droisoned; by R9 nothing they are shown does.

## Almanac

1. The Drunk token does not go in the bag; a Townsfolk token does, and whoever draws it is the Drunk for the whole game. The Storyteller knows; the player does not. [outside: setup, other]
2. The Drunk is an Outsider and has no ability: where the Townsfolk ability would affect the game, it does not. [P3 for a phantom]
3. The Storyteller acts as though the player were that Townsfolk: if it would wake at night, the Drunk is woken to act. [A6, L5a, R9; Y1, Y5]
4. Where the Townsfolk would be given information, the Drunk may be given false information. [P4]
5. While preparing the first night the Storyteller marks which Townsfolk token is the Drunk's. [outside: setup, storyteller]
6. A Drunk shown the Soldier dies when the Imp attacks them. [P3; outside: protection]
7. A Drunk shown the Empath is told 0 beside one evil neighbour, and 1 the next night. [P4, R12]
8. A Drunk shown the Ravenkeeper, killed at night, is woken, chooses a player, and may be told a character that player is not. [E3, L5a, P4]
9. A Drunk shown the Undertaker may be told that the Drunk was executed when the Fortune Teller was: any character on the script. [P4, R12]

## Outside the theory

- **setup**: the token that goes in the bag in the Drunk's place.
- **storyteller**: which Townsfolk the Drunk is shown.
- **protection**: the Soldier's protection, which the Drunk lacks.
- **other**: a shown character that differs from `character(p)`, and a phantom whose existence does not depend on its source failing. Whether the Drunk counts as drunk (`Droisoned`) is not said by the entry.

## Jinxes

- Boffin: the Demon cannot have the Drunk ability. [outside: jinx]
- Mathematician: the Mathematician learns if the Drunk's ability yielded false information or failed to work properly. [outside: jinx]
