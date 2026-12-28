---
id: hellslibrarian
name: Hell's Librarian
type: fabled
ability: "When a player talks after the Storyteller has asked for silence, something bad might happen to them: the Storyteller chooses whether, what, and for how long."
flags: [standing, public]
outside: [fabled, storyteller, public, death, voting, madness]
---

# Hell's Librarian

## Official ability

> Something bad might happen to whoever talks when the Storyteller has asked for silence.

## Formal ability

> When a player talks after the Storyteller has asked for silence, something bad might happen to them: the Storyteller chooses whether, what, and for how long.

- **"the Storyteller chooses whether, what, and for how long"**: "might" and "something bad" are the Storyteller's choices (E6), and a penalty needs an end.

## Instance

- The holder is the Storyteller, who is always alive and never droisoned (theory 1), so x is functional at every tick it is instantiated (A4, A5, A6).
- Flags: `standing`, `public`.
- On a breach by q, at the Storyteller's choice: one of `Die(q)`, `field droison(q) [x, chosen expiry]`, `field cannotVote(q) [x, dusk]`, `field mad(q, …) [x, chosen expiry]`, another penalty, or nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| any time the Storyteller asks for silence for a stated period | `Tell(all, "silence")`, with a reminder that the Hell's Librarian is in play if needed. | None. |
| a player talks or interrupts in that period | The Storyteller may tell q that something bad happens to them. | The Storyteller chooses a penalty for q, or none. |

## Experiential

The holder is the Storyteller, who is never droisoned, so there is no droisoned presentation of this ability. Nobody is woken or asked anything. All players hear the request for silence; a punished player may be told, in public, that something bad happens to them, not necessarily what.

## Almanac

1. The Storyteller may put the Hell's Librarian in play at any time. [outside: fabled]
2. The Storyteller may ask for silence at any time, for a particular period; it may cover the time before the game and the night. [outside: public]
3. A player who talks or otherwise interrupts in that period may be punished; the Storyteller chooses whether. [E6; outside: storyteller]
4. The penalty is the Storyteller's choice. Recommended: the player dies, has no ability for a day, or may not vote for a day; poisoning and madness are also named. A poisoning is `field droison(q) [x, expiry]`. [A5, A8; outside: storyteller, death, voting, madness]
5. The Storyteller may mark the player and decide the penalty later. [E6; outside: storyteller]
6. Example: two players keep talking; the Storyteller chooses that one dies and the other may not vote today. [outside: storyteller, death, voting]

## Outside the theory

- **fabled**: a Storyteller-held ability added mid-game.
- **storyteller**: whether there is a penalty and what it is.
- **public**: a request for silence, and talking against it.
- **death**: death as a penalty.
- **voting**: "may not vote for a day".
- **madness**: madness as a penalty.
