---
id: matron
name: Matron
type: traveller
ability: "Each day, at one time, you may publicly choose up to 3 pairs of players, one pair after another: each pair swaps seats permanently. Players may not leave their seats to talk in private."
flags: [public, standing]
outside: [seating, public, other]
---

# Matron

## Official ability

> Each day, you may choose up to 3 sets of 2 players to swap seats. Players may not leave their seats to talk in private.

## Formal ability

> Each day, at one time, you may publicly choose up to 3 pairs of players, one pair after another: each pair swaps seats permanently. Players may not leave their seats to talk in private.

- **"at one time"**: a Matron who swaps one or two pairs may not swap more later that day.
- **"one pair after another"**: the swaps are applied in order, so one player may be moved more than once.
- **"permanently"**: the new seating stays until a Matron changes it again.

## Instance

- Flags: `public`, `standing`.
- On each chosen pair (p, q): `Swap(p, q)` (a name of our own), exchanging seats with everything attached to them.
- Standing: `field seatedTalkOnly [x, none]` on the table (a name of our own; a field with no single target).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `day`, once | holder(x) may declare; `Choose` up to 3 pairs of players, in order. | `Swap` each pair in order. |
| `standing` | None. | Players talk in private only with their immediate neighbours, seated. |

## Experiential

Not woken. Used in public, so its holder is shown nothing in private. Once each day the holder may name up to three pairs of players at the table. A droisoned holder may still choose; the theory gives that the declaration is taken (P1) and nothing follows from it (P3). The almanac does not say how the Storyteller presents this to the table.

## Almanac

1. The Matron may swap two players' seats up to three times a day; the new order lasts until a Matron changes it. [outside: seating]
2. The same player may be moved more than once. [definition of the choice]
3. A player who finds moving difficult is exempt and stays put. [outside: other]
4. Players may talk privately only with their immediate neighbours, seated; a player who leaves their seat may not talk about the game to anyone until they return. The players police this themselves. [outside: public]
5. The almanac states this restriction "with the Matron in play"; the theory would hold it only while the ability is functional, and the almanac does not rule on a dead or droisoned Matron. [A6; outside: public]
6. A Matron who swaps only one or two pairs may not swap another pair later that day. [definition of the occasion]
7. The swaps happen one after another, and each player's character token and reminders move with them. [outside: seating]
8. A swap changes who neighbours whom for every ability that reads neighbours (the Matron may seat themself beside a Tea Lady). [outside: seating]

## Outside the theory

- **seating**: seat order as state that an ability changes.
- **public**: an ability used by declaration; a rule on what players may say and where.
- **other**: an exemption for a player who cannot easily move; a field on the whole table.
