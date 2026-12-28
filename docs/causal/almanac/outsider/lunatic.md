---
id: lunatic
name: Lunatic
type: outsider
ability: "You are shown a Demon character that is not yours, and are woken, asked and told as that Demon would be; your choices do nothing and what you are told may be false. On the first night the Demon is told who you are, and each night which players you chose."
flags: [standing]
outside: [setup, night-order, storyteller, other]
---

# Lunatic

## Official ability

> You think you are a Demon, but you are not. The Demon knows who you are & who you choose at night.

## Formal ability

> You are shown a Demon character that is not yours, and are woken, asked and told as that Demon would be; your choices do nothing and what you are told may be false. On the first night the Demon is told who you are, and each night which players you chose.

- **"shown a Demon character that is not yours"**: "you think you are a Demon": the token the player sees differs from `character(p)`.
- **"woken, asked and told as that Demon would be"**: the Lunatic has the Demon's experiential and none of its effect.
- **"the Demon is told"**: "knows" is a `Tell` to the Demon: once who the Lunatic is, and each night their choices.

## Instance

- Flags: `standing`.
- Setup: the Storyteller chooses a Demon ability d (the in-play Demon's or another).
- `new y [d, holder(x), x, semi, phantom]`, not lapsing (theory Y1, Y5): the Lunatic only appears to have d.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | A Demon token and the Lunatic token go in the bag; in the Grimoire the player who drew a Demon token is made the Lunatic. | `shown(holder(x)) = d`. |
| `firstNight` (7 or more players) | `Wake`; `Tell` holder(x) as many players as there are Minions in play; `Tell` 3 good characters. `Tell(Demon, "you are the Demon")`; `Tell(Demon, holder(x) is the Lunatic)`. | None. |
| `night` | The night protocol of d, addressed to holder(x). Then, before the Demon acts: `Tell(Demon, the players holder(x) chose)`. | None. |

## Experiential

The experiential of the shown Demon d, including the Demon's first-night information: woken, shown a number of players equal to the number of Minions in play (any players at the table), shown 3 good characters on the script (in play or not). Each night d would act: woken and asked as d is, answers from d's domain. The almanac does not say what changes if the Lunatic is droisoned; by R9 nothing they are shown does.

## Almanac

1. The Lunatic does not know their real character or alignment. [outside: other]
2. The Lunatic is woken each night to act as the Demon in play would, and their choices have no effect, because they have no Demon ability. [A6, P3 for a phantom; Y1, Y5]
3. On the first night the Lunatic is shown Minions and three bluffs, and either may be wrong: the players need not be Minions, the characters may be in play. [P4 for a phantom]
4. The players shown are as many as there are Minions in play. [domain of the `Tell`]
5. On the first night the Demon is told they are the real Demon and which player is the Lunatic. [P4]
6. Each night the Lunatic is woken before the Demon; the Demon is then shown the Lunatic and the players the Lunatic chose, and then acts. [P4; outside: night-order]
7. In setup the Lunatic and Demon tokens both go in the bag and are swapped in the Grimoire. [outside: setup]
8. The Storyteller may have the Lunatic think they are a Demon other than the one in play, by bagging two Demon tokens. [outside: setup, storyteller]
9. A Lunatic shown the Shabaloth chooses two players each night; they do not die. [P3]
10. A Lunatic shown the Zombuul is woken only when a Zombuul would be. [L5a]

## Outside the theory

- **setup**: the token swap, and a second Demon token in the bag.
- **night-order**: the Lunatic before the Demon, and the first-night Demon information.
- **storyteller**: which Demon the Lunatic is shown.
- **other**: a shown character that differs from `character(p)`, and a phantom whose existence does not depend on its source failing. Also the Demon's first-night information (Minions, bluffs), which the Lunatic's copies.

## Jinxes

- Mathematician: the Mathematician learns if the Lunatic attacks a different player than the real Demon attacked. [outside: jinx]
