---
id: snakecharmer
name: Snake Charmer
type: townsfolk
ability: "Each night, choose an alive player: if they are the Demon, you and they swap characters and alignments, and then the player who became the Snake Charmer is poisoned permanently."
flags: []
outside: [alignment, other]
---

# Snake Charmer

## Official ability

> Each night, choose an alive player: a chosen Demon swaps characters & alignments with you & is then poisoned.

## Formal ability

> Each night, choose an alive player: if they are the Demon, you and they swap characters and alignments, and then the player who became the Snake Charmer is poisoned permanently.

- **"if they are the Demon"**: "a chosen Demon": nothing happens otherwise.
- **"swap characters and alignments"**: two character changes (E5) and an exchange of alignments, not a setting of them.
- **"and then"**: the poisoning is a new tick, after the swap (E2).
- **"poisoned permanently"**: the almanac's word. The poison has no source: the ability that made it is replaced by the swap.

## Instance

- Flags: none.
- On the choice of the Demon d, with c its character: `Change(holder(x), c)`; `Change(d, Snake Charmer)`; the two swap alignments; then `field droison(d) [none, none]`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` an alive player; `Choose` p. | If p is the Demon, of character c: `Change(holder(x), c)`, `Change(p, Snake Charmer)`, alignments swapped; then `field droison(p) [none, none]`. `Tell` the old holder "you are c" and their new alignment; `Tell(p, "you are the Snake Charmer")` and their new alignment. |

## Experiential

Each night: woken, asked for a player, answers any alive player (themself included). Told nothing, unless the swap happens: then shown "you are", their new alignment, and a Demon character on the script. The player who becomes the Snake Charmer is woken and shown "you are", their new alignment, and the Snake Charmer.

## Almanac

1. If the chosen player is not the Demon, nothing happens. [P3]
2. If the chosen player is the Demon, the Snake Charmer becomes that Demon and the Demon becomes the Snake Charmer, at once. [E5, E2]
3. The former Demon is poisoned permanently. The field has no source, since the instance that made it was replaced by the swap and a sourced field would have died with it. [A7, L8]
4. The swap and the poisoning stand although the ability that made them is replaced in making them. [R1]
5. A Philosopher who has the Snake Charmer ability and chooses the Demon swaps their own character: the Demon becomes a poisoned Philosopher. [theory 2.1, E5]
6. Both players are told their new character and alignment. [outside: other]
7. The alignments are swapped, not set: an evil Snake Charmer and an evil Demon both stay evil; a good Demon makes the old Snake Charmer good. [outside: alignment]
8. A Snake Charmer who chooses themself changes nothing. [P3]

## Outside the theory

- **alignment**: swapping alignments.
- **other**: a `Tell` to a player who is not the holder, and one to the holder that happens only as an effect, so a droisoned Snake Charmer who chooses the Demon is shown nothing.
