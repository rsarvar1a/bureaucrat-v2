---
id: gnome
name: Gnome
type: traveller
ability: "When you enter play, the Storyteller chooses another player of your alignment and tells all players who it is. Each time that player is nominated, before voting starts, you may publicly choose that the nominator dies; the vote still happens."
flags: [public]
outside: [alignment, public, voting, death, storyteller, travellers]
---

# Gnome

## Official ability

> All players start knowing a player of your alignment. You may choose to kill anyone who nominates them.

## Formal ability

> When you enter play, the Storyteller chooses another player of your alignment and tells all players who it is. Each time that player is nominated, before voting starts, you may publicly choose that the nominator dies; the vote still happens.

- **"When you enter play"**: "start knowing": once, at the Gnome's arrival, whenever that is.
- **"the Storyteller chooses … and tells all players"**: who picks, and that the telling is a public announcement.
- **"before voting starts"**: the window for the kill.
- **"the vote still happens"**: the nomination stands though its nominator is dead.

## Instance

- Flags: `public`.
- Compound (A13): one delegate, made if x functions when it is made. The delegate, at the start: the Storyteller chooses q of the holder's alignment; `field mark(q, amigo) [delegate, none]` (a name of our own).
- On each use: `Die(n)` for the nominator n.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onInstantiation` | The Storyteller chooses q ≠ holder(x). `Tell(every player, "q is of the Gnome's alignment")`. | None of its own: the delegate marks q (`field mark(q, amigo)`). Truth (P4): q has holder(x)'s alignment at that tick. |
| `onNomination` (of q, by n) | holder(x) may declare, before voting starts. | `Die(n)`. The vote on q proceeds. |

## Experiential

Never woken. Once, on entering play: hears, with everyone, the announcement naming one other player at the table. Each time that player is nominated: may declare, or not. A droisoned holder may still declare; the theory gives that the declaration is taken (P1) and nothing follows from it (P3). The almanac does not say how the Storyteller presents this to the table. By R10 the announcement is made once and not corrected.

## Almanac

1. The Storyteller publicly announces one other player who has the Gnome's alignment when the Gnome starts. [P4; outside: alignment, public]
2. The announcement is made when the Gnome enters play: before the first night for a Gnome in from the start, on the day of arrival otherwise. [P2; outside: travellers]
3. It is the Gnome who must speak up when that player is nominated; the Storyteller may not prompt. [outside: public]
4. If that player changes alignment, the Gnome's alignment does not change. [outside: alignment]
5. The Gnome may use the ability any number of times in the game, including none; that player can still be nominated only once a day. [outside: voting]
6. The use must come after the nomination and before voting starts. [outside: voting]
7. When the Gnome uses it and the Storyteller confirms, the nominator dies immediately, and the vote for execution still occurs. [outside: death, voting]
8. The Storyteller may refuse to recognise a nomination or a use that a player was pressured into. [outside: storyteller]
9. A droisoned Gnome's use kills nobody; the mark stays, and the next nomination of that player may be answered once the Gnome functions. [P3, A13]

## Outside the theory

- **alignment**: sharing an alignment, and its later change.
- **public**: a telling addressed to every player; an ability used by declaration.
- **voting**: nominations, the moment before voting, and a vote that outlives its nominator.
- **death**: the kill.
- **storyteller**: refusing a pressured nomination or use.
- **travellers**: entering play after the game has begun.
