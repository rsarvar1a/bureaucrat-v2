---
id: villageidiot
name: Village Idiot
type: townsfolk
ability: "Each night, choose a player: you are told whether they are good or evil. [At setup, the Storyteller may replace 1 or 2 Townsfolk with Village Idiots; if so, the Storyteller chooses 1 Village Idiot, who is drunk permanently.]"
flags: [setup]
outside: [setup, alignment, storyteller, night-order, jinx]
---

# Village Idiot

## Official ability

> Each night, choose a player: you learn their alignment. [+0 to +2 Village Idiots. 1 of the extras is drunk]

## Formal ability

> Each night, choose a player: you are told whether they are good or evil. [At setup, the Storyteller may replace 1 or 2 Townsfolk with Village Idiots; if so, the Storyteller chooses 1 Village Idiot, who is drunk permanently.]

- **"you are told whether they are good or evil"**: the two-valued domain.
- **"the Storyteller may replace 1 or 2 Townsfolk"**: "+0 to +2": who chooses, and that the extras take Townsfolk places.
- **"drunk permanently"**: the drunkenness has no source, so it outlasts every other Village Idiot.

## Instance

- Flags: `setup`.
- At setup, if there is more than one Village Idiot: the Storyteller chooses one, q; `field droison(q) [none, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | None. | The Storyteller may replace one or two Townsfolk with Village Idiots. If there is more than one, the Storyteller chooses one, q: `field droison(q) [none, none]`. |
| `night` | `Wake`; `Ask` a player; `Choose` p; `Tell` v ∈ {good, evil}. | None. Truth (P4): v is the alignment of p. |

## Experiential

Each night: woken, asked for a player, answers any player at the table, shown good or evil.

## Almanac

1. Which Village Idiot is drunk is the Storyteller's choice at setup. [E6; outside: setup, storyteller]
2. There may be one, two or three Village Idiots, whatever the number of players. [outside: setup]
3. A lone Village Idiot is sober. [outside: setup]
4. The drunk Village Idiot may be told the truth. [P4]
5. Added Village Idiots replace other Townsfolk. [outside: setup]
6. A Village Idiot created mid-game is one instance; the setup clause does not run. [E5; outside: setup]
7. Each Village Idiot has its own occasion each night, one after another. [P1; outside: night-order]
8. If every sober Village Idiot leaves play, the drunk one stays drunk: the field has no source. [A7, A8]
9. If a sober Village Idiot becomes droisoned by other means, the drunk one stays drunk. [A7, A8]

## Outside the theory

- **setup**: adding copies of a character in place of Townsfolk; a drunkenness assigned at setup.
- **alignment**: good and evil.
- **storyteller**: how many are added; which is drunk.
- **night-order**: several holders of one character acting in turn.
- **jinx**: the jinxes below.

## Jinxes

- Boffin: if there is a spare token, the Boffin can give the Demon the Village Idiot ability. [outside: jinx]
- Pit-Hag: if there is a spare token, the Pit-Hag can create an extra Village Idiot. If so, the drunk Village Idiot might change. [outside: jinx]
