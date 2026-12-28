---
id: cultleader
name: Cult Leader
type: townsfolk
ability: "Each night, the Storyteller chooses one of your alive neighbours: you become their alignment, and are told if yours changed. Once per day, you may publicly call a vote: if all good players vote to join your cult, your team wins."
flags: [public]
outside: [alignment, seating, night-order, voting, travellers, win, public, storyteller, other, jinx]
---

# Cult Leader

## Official ability

> Each night, you become the alignment of an alive neighbor. If all good players choose to join your cult, your team wins.

## Formal ability

> Each night, the Storyteller chooses one of your alive neighbours: you become their alignment, and are told if yours changed. Once per day, you may publicly call a vote: if all good players vote to join your cult, your team wins.

- **"the Storyteller chooses one of your alive neighbours"**: who picks when the two neighbours differ.
- **"are told if yours changed"**: the almanac wakes the holder only on a change.
- **"Once per day, you may publicly call a vote"**: the almanac's occasion for the second sentence, which the official text leaves unstated.
- **"your team wins"**: the team is the holder's alignment at the vote.

## Instance

- Flags: `public`.
- Each night: the Storyteller chooses an alive neighbour q; `SetAlignment(holder(x), alignment(q))`.
- By day, on the call: a public vote; if every good player votes to join, `Win(alignment(holder(x)))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | None of its own: the wake depends on the effect. | The Storyteller chooses an alive neighbour q; `SetAlignment(holder(x), alignment(q))`. If the alignment changed: `Wake`; `Tell` good or evil. |
| `day`, at most once, when the holder calls it | The holder declares publicly; the Storyteller runs a vote as for an exile; the Storyteller announces a win or that nothing happens. | If every good player voted to join: `Win(alignment(holder(x)))`. |

## Experiential

Night: woken only if their alignment changed, then shown a thumb: good or evil. Otherwise not woken. Day: may declare the cult once; every player may raise a hand; the town hears either that a team has won or that nothing happens. A droisoned Cult Leader's alignment does not change, so by the almanac's rule they are not woken; by day their vote is run in full and nothing happens. The almanac does not say whether a droisoned Cult Leader may be woken and shown a false thumb.

## Almanac

1. The change happens at the end of each night. [outside: night-order]
2. The holder becomes the alignment of an alive neighbour: good if both are good, evil if both are evil, the Storyteller's choice if they differ. [E6; outside: alignment, seating, storyteller]
3. The holder is woken and told only if their alignment changed; if it did not, they are not woken. The shape of the night therefore depends on hidden state. [conflict: L5]
4. Once per day, at any point in the day, the holder may publicly form a cult. [P1; outside: public]
5. The vote is run as an exile vote and needs no vote token. [outside: voting, travellers]
6. If all good players vote to join, the game ends at once and the holder's team wins; otherwise nothing happens. [outside: win, alignment]
7. A player who is not the Cult Leader may declare a cult; the Storyteller runs the vote in the same way and declares that nothing happens. [outside: public]
8. A droisoned Cult Leader's vote forms no cult even if all players join. [P3]
9. A droisoned Cult Leader does not change alignment, whatever their alive neighbours are. [P3]
10. The neighbours read are those alive at the tick judged, so a death earlier that night changes them. [P2; outside: seating, night-order]

## Outside the theory

- **alignment**: changing the holder's alignment; "all good players"; "your team".
- **seating**: alive neighbours.
- **night-order**: "at the end of each night".
- **voting**: a vote that is not a nomination and needs no vote token.
- **travellers**: the exile vote the cult vote is modelled on.
- **win**: a team winning by the vote.
- **public**: the declaration, the vote, and the Storyteller treating a bluffer's declaration the same way.
- **storyteller**: which neighbour when they differ.
- **other**: a wake that happens only if the effect changed something: the theory's experiential reads no hidden state (L5), so it cannot give this protocol.
- **jinx**: Boffin, Pit-Hag.

## Jinxes

- Boffin: if the Demon has the Cult Leader ability, this ability cannot turn them good. [outside: jinx]
- Pit-Hag: if the Pit-Hag turns an evil player into the Cult Leader, their own ability cannot turn them good. [outside: jinx]
