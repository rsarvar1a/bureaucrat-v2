# ADR-007: Shared seats (hydras)

## Status

Accepted (2026-12-07). Phase A of the hydra work: several members share a seat and speak as
themselves. The masked voice and hidden splits build on it.

## Context

A hydra is several members, its heads, playing one seat: one character, one vote, one nomination,
one whisper allowance, one thread with the Storytellers. The community ran these with shared
accounts. Everything a seat does is already recorded against one Participant: `Seating.player`,
`Whisper.initiator`, `WhisperParticipant`, thread memberships and thread tags, `Follow.target`.
Votes and nominations are keyed on the seat itself.

## Decision

- `Seating.player` stays, and is the hydra's **lead**. The other heads are rows of
  `SeatHead(seat, participant)`; they keep role `Player`. A participant is a seat's player or one
  of its heads, never both, and a seat with heads has a lead.
- A member is turned into whom they act as in one place: `principalOf` (`games/hydra/principal.ts`,
  over `standingOf` in `drizzle/seat-heads.ts`). A head's principal is their seat's lead. Every
  handler that takes an actor (whispers, votes, nominations, Details) asks it, so the record stays
  on the lead and any head may act, last write wins.
- Heads go where the lead goes: `joinThreads` and `leaveThreads` carry the heads of the seat a
  participant leads, as they carry Backpackers. A head leads nobody, so moving one moves only them.
- **The lead changes by the two rows trading members** (`swapLead`), not by repointing the seat.
  The seat's record is on the lead's row and stays there; the heads of a seat are in the same
  threads, so nothing else moves. A lead who is removed or substituted out hands the seat on
  first (`yieldLead`) and leaves as a head.
- Backpackers follow the seat: their `Follow` targets the lead, and a Player who becomes a head
  has theirs repointed.
- Formation is a Storyteller's: the Heads pane of a seat (`gseatheads`) and `/hydra`. A Player
  seated alone may fold their seat into another only before Start, since afterwards the seat has
  votes and whispers of its own.
- A hydra is one player wherever seats are counted (the whisper allowance, the votes needed) and
  each head is a player wherever people are (winners, records, rankings, ratings).

## Alternatives

- **`Follow` with a kind.** Heads would ride the Backpacker plumbing, but every reader of `Follow`
  would need a filter, and a missed one lists heads as Backpackers or, later, leaks a hidden split.
- **A seat-membership table replacing `Seating.player`.** The honest model, and a rewrite of every
  `seat.player` path, the cascade that keeps a seat with its player, and the whisper tables.

## Consequences

- A Participant id no longer names one person for the life of a game: after `swapLead` the lead's
  id belongs to another member. Nothing may cache id → member across a lead change; re-read by
  member (`getParticipantByMember`) as `yieldLead` does.
- A hydra exists only while its seat does: removing the seat unseats every head.
- A withdrawn game's requeued entry carries its heads back as ordinary Player signups.

## The den

A hydra has two private threads. Its thread with the Storytellers is the seat's, as any player's
is: talk with them and among the heads, and nothing typed there is ever said aloud. Its **den**
(a `den` managed thread, heads only, made with the Speak card in a conjoined game) is the bot's
side of speaking for it: the card, the prompts and the replies to them, and what the bot has to
tell the hydra where splits are hidden. The Speak card is itself what a head replies to: it
says where the hydra speaks, carries the two destination selects and Reply to…, and belongs to the
hydra, so a change by one head is a change for all. Its target is the seat's one `Mouthpiece` row
(`setTarget`), which starts on the town square. `/say` never touches the card: its own ephemeral pane sends the words it was given,
or those written in its Write… form, which keeps a head's typing out of sight. Where this record says a head speaks "from the den" or
"in the hydra's own thread", the den is meant.

## Who acts

By default any head acts for the seat and the last write wins. `GameSettings.hydraAuthority` set
to `lead` (Seating config) keeps nominating, voting, defending, and making, answering, ending and
promoting whispers to the lead; the other heads are told so (`barredHead`,
`S.errors.hydraLeadOnly`). They still read everything, and still speak as the hydra. A Storyteller
changes the lead from the Heads pane or `/hydra lead`.

## Voice, relay and splits

Three settings of a game say how its hydras appear (`GameSettings.hydraVoice`, `hydraRelay`,
`hydraSplits`, set from Seating config; `hydraModes` is how they take effect).

- **Voice** is `separable` (heads type as themselves) or `conjoined`: what a hydra says is posted
  under its name and avatar by a webhook on the game channel (`Game.webhook`,
  `games/hydra/relay.ts` `speakAs`). Every such message is a `ProxiedMessage` row written before
  the send and keyed on the head's own message, so a restart or a repeated event never says it
  twice, and `/hydra who`, the message stats and the offsite copy can tell who typed it.
- **Relay** (conjoined only) is `in-place`, where a head's message in a game thread is said again
  as the hydra and then deleted, or `den`, where nothing is deleted. In both, a head may speak from
  the hydra's own thread: `/say` or the pinned Speak card opens a destination picker (`ghydrasay`)
  that either sends at once or posts a prompt in the den, and **a reply to that prompt** is copied
  to the destination, files included (`Mouthpiece`). Only such replies leave the den, so talk
  among the heads cannot be misdirected. A hydra has one prompt at a time, good for any number of replies; choosing where to speak again takes it down. A reply is deleted once it has been said, so the den stays an interface and not a log (`/hydra edit` and `/hydra unsay` change what was said); one that could not be said stays, marked. A webhook cannot reply, so `/say reply:` and the
  pane's **Reply to…** take a message link or id (`replyTarget`) and the hydra's message opens
  with a linked quote of it, as an in-place relay does for a native reply. The message must be
  where the hydra speaks; a link moves the pane there. On a prompt it is spent by the first reply
  (`Mouthpiece.replyTo`).
- **Splits** are `known`, or `hidden`: the bot never shows the town which members form a hydra.
  Hidden takes conjoined voice and the den relay with it, since a typing indicator or a message
  seen before its replacement ties a member to a hydra. What a head types among the town is
  removed with a note in the den. Every public surface draws a hydra through a masked row
  (`views/games/hydra/mask.ts`, `Hydras.show`): name alone, no head looked up. Whispers are
  invited by seat, and a hydra is not put in the whisper thread, whose member list would name it:
  it gets a **booth** (`games/whispers/booths.ts`, a `booth` managed thread tagged
  `<whisper thread>|<lead>`), and the bot carries speech between the booths and the thread. A
  booth locks and unlocks with its thread. Every copy the bot makes in a booth is a `BoothEcho` row
  naming the whisper-thread message it copies, so a reply made on any side opens with a quote
  linked to the answered message as each side has it (a webhook cannot reply natively). Kibitzers
  are not joined to the ST threads of such a game, so one may watch without learning the splits.
  A head's reaction where the town reads is taken off and held for the hydra as a `MaskedReaction`
  row (`hydra/reactions.ts`): shown as a line beneath a message the game's webhook wrote, or as
  the bot's own reaction on one it cannot rewrite. One made in a booth stays and is carried to
  the whisper thread and the other booths the same way. A reaction made in the whisper thread
  itself, by someone who plays alone or watches, is held for that member and shown in the booths. A custom emoji from a server the bot
  is not in is copied into the application's own to react with (`hydra/borrowed-emoji.ts`,
  `BorrowedEmoji`): 1000 copies across every server, the longest unused evicted past that.
  The same copy stands in for such an emoji in what a hydra says (`withBorrowedEmoji`, in
  `speakAs`, a booth's copies and an edit): the webhook is the application's, so it may write the
  application's emoji, where one from another server would show only if everyone there may use
  external emoji. At most ten new copies are made for one message; the rest stay as typed.
- Where hydras speak from the den (relay `den`, so hidden splits too) a head cannot write in the
  game channel itself while the game runs (`mutedInTown`, written by `syncMemberOverwrite` as
  the whisper silence is): typing there would be said by nobody and would show the town who typed.
  Discord cannot shut the channel's public threads without shutting the den and booths too.
- A game that hides its splits may move the town into threads (`hydraTown`, `hydra/town.ts`): one
  `town` thread that everyone reads and only the Storytellers and the Kibitzers write in (it is
  locked, which leaves it to those who manage threads and to the webhook), and a booth on it for
  every seat, exactly as a whisper has for a hydra. Every player is in the thread, so its member
  list tells nothing, and it is where a reaction's line names every hydra that holds it. Heads then talk without `/say` or the den, and the game channel is
  the Storytellers' to announce in. Everything a whisper's booths do (relay, reply quotes,
  reactions) the town's do, because both are found by the same tag. Someone who plays alone has a
  booth too, said under their own name, so that a seat in a synchronous whisper can be shut out of
  the town alone: its booth is locked (`syncTownLock`, called wherever a seat's overwrite is
  synced). Start therefore makes a thread a seat, and waits out Discord's limit on new threads.
- Where splits are hidden every held seat is a hydra, if only of one (`speaksAsSeat`): a member
  who plays alone speaks by webhook under the seat's name, has a den and booths, and is masked like
  any other. Telling who is in a hydra from who is not is the first half of telling who is in
  which. A seat with no name is given `Seat N` when the game needs one (`namePersonas`).
- Pings: `!12` is seat 12 and `!st` the Storytellers, written out in everything the bot says for
  a seat or copies into a booth (`withPings`). Discord's own `@` would name a member, and in a
  private thread add them to it. A seat the bot speaks for is written by name, and its heads are
  mentioned for real in their den with a link to the message as they can open it (`tellPinged`).
  A ping never tells of a thread: a seat is told only when it can read the message (so only the
  seats in a whisper, for one made there), and the Storytellers' mention is written where it is
  said (a whisper's own thread included: they are in it) and their name alone in every booth. The game's end sets splits back to `known` and says who
  each hydra was.

What hiding cannot do: the roster is public (ADR-005), the heads hold the Players role, and Discord
shows who is in the game channel. Only the grouping is hidden, and only from what the bot draws.
