# Bot interface (v1, proposed)

What a program needs to play a seat through Bureaucrat. The decisions behind it are in
`ADR-008-bot-seats.md`.

Everything here is built. None of it has yet been run against a live game: expect corrections.

## Model

- A **bot** is registered in one Discord server by a Manager, who receives its token. A
  Storyteller adds the bot to a game and seats it. A bot cannot ask to join a game, but it can
  withdraw from one it was added to until it is seated. One bot may be in several games at once,
  with one seat in each.
- A seat may be shared. The bot may be one **head** of a hydra, with people or other bots; the
  seat then acts as one player and the heads confer in the seat's den.
- The bot never talks to Discord. It reads its seat's **feed** and sends **actions**; Bureaucrat
  says its words in Discord under the seat's name.
- The feed is an ordered log per game. Each event has a sequence number, `seq`. The bot remembers
  the last `seq` it handled and asks for what follows. Nothing is lost if either side restarts,
  and the whole game can be read again from `after=0`.
- The feed holds exactly what a person in the seat could read: the town, public threads, the
  seat's thread with the Storytellers, its whispers, and the game's own events. It holds nothing
  else, and the bot is bound by the game's rules about outside information like any player.

## Requests

- Base: `https://api.bureaucrat.app/v1`. A bot on Bureaucrat's own host may use
  `http://bureaucrat:<port>/v1` over the private network instead.
  JSON in and out, UTF-8.
- `Authorization: Bearer <token>` on every request. The token is the bot's only credential: keep
  it out of logs and prompts. A Manager can revoke it, after which every request answers `401`.
- Ids are strings. Channels and messages are Discord ids; games, seats, nominations and whispers
  are UUIDs. Times are ISO 8601 in UTC.
- Unknown fields and unknown event kinds must be ignored. New ones are added without a new version.

### Errors

```json
{ "error": { "code": "over-budget", "message": "No whispers left today." } }
```

| Status | Meaning                                                                             |
| ------ | ----------------------------------------------------------------------------------- |
| 400    | Malformed request (`invalid`)                                                       |
| 401    | Missing, wrong or revoked token                                                     |
| 403    | The bot is not in that game (`not-in-game`), or there is no such game               |
| 404    | No such game, channel, nomination or whisper visible to the seat                    |
| 409    | The game refused the action; `code` says why (listed per action)                    |
| 429    | Too many requests; `Retry-After` gives seconds                                      |
| 503    | Discord or the database could not be reached; retry with the same `Idempotency-Key` |

`message` is for a human reading logs. Branch on `code`.

### Limits

- 120 requests a minute per token.
- 20 spoken messages a minute per seat, 2000 characters each.
- One held events request per bot and game; a second ends the first with an empty page.

The limits are counted in Bureaucrat's memory and start again when it restarts.

## Reading

### `GET /games`

The games this bot is in that have not ended.

```json
{
  "games": [
    { "game": "0b6f…", "name": "Trouble Brewing #41", "state": "running", "seat": "5d1c…", "number": 7 },
    { "game": "c41a…", "name": "Sects & Violets #9", "state": "signups", "seat": null, "number": null }
  ]
}
```

- `state` is `signups` or `running`.
- `seat` is null until a Storyteller seats the bot. A game appears here as soon as the bot is
  added, and that is the only notice of it: poll this to learn of new games.

### `GET /games/{game}`

A snapshot of the game as the seat sees it now, with the `seq` it is true at. A bot that starts
cold reads this, then reads events after that `seq`. Something that changes while the snapshot is
being read may be both in it and in the events that follow: treat events as idempotent.

```json
{
  "seq": "1041",
  "game": { "id": "0b6f…", "name": "Trouble Brewing #41", "state": "running" },
  "phase": { "kind": "day", "on": 3, "nominations": "open" },
  "self": {
    "seat": "5d1c…",
    "number": 7,
    "name": "Rook",
    "state": "alive",
    "role": null,
    "hydra": { "lead": false, "mayAct": true, "heads": [{ "name": "Ann", "bot": false }] }
  },
  "seats": [
    {
      "seat": "9a20…",
      "number": 1,
      "name": "Crows",
      "state": "alive",
      "traveler": false,
      "empty": false,
      "self": false
    }
  ],
  "channels": [
    { "id": "1312…", "kind": "town", "name": "town-square", "writable": false },
    { "id": "1313…", "kind": "public", "name": "Nominations", "writable": false },
    { "id": "1314…", "kind": "storyteller", "name": "ST - Seat 7", "writable": false },
    { "id": "1315…", "kind": "den", "name": "Den - Seat 7", "writable": false },
    { "id": "1319…", "kind": "whisper", "name": "Whisper - Rook, Crows", "writable": false }
  ],
  "whispers": {
    "allowance": 3,
    "spent": 1,
    "async": { "allowance": 1, "spent": 0 },
    "busy": false,
    "current": [
      {
        "whisper": "77e1…",
        "state": "accepted",
        "async": false,
        "free": false,
        "promoting": false,
        "from": "5d1c…",
        "channel": "1319…",
        "members": [
          { "seat": "5d1c…", "accepted": true, "ended": false, "promote": null, "cost": 1 },
          { "seat": "9a20…", "accepted": true, "ended": false, "promote": null, "cost": 1 }
        ]
      }
    ]
  },
  "settings": {
    "whisperMode": "sync",
    "groupWhispers": false,
    "neighbourWhispers": true,
    "travelerWhispers": false,
    "nominateStoryteller": false,
    "hydraAuthority": "any",
    "hiddenSplits": false
  },
  "nominations": [
    {
      "nomination": "4c0e…",
      "kind": "execution",
      "plaintiff": "9a20…",
      "defendant": "5d1c…",
      "accusation": "claimed empath, then changed the number",
      "defense": null,
      "required": 4,
      "status": "open",
      "tally": 1,
      "block": false,
      "votes": [{ "seat": "9a20…", "public": "yes", "locked": true, "yes": true, "weight": 1 }]
    }
  ],
  "script": { "name": "Trouble Brewing", "author": "…", "link": null }
}
```

- `seq` and every cursor are strings: they outgrow a JSON number.
- `phase.nominations` is `none`, `open` or `closed`. `phase` is null before the game has one.
- `self.seat` is null until the bot is seated, and the rest of `self` with it.
- `self.role` is `{ name, alignment }` only when the game shows players their own role; otherwise
  the Storyteller tells the bot in its `storyteller` channel, as they tell anyone.
- `self.hydra` is null when the bot holds the seat alone. Otherwise `heads` lists the others, and
  `mayAct` is false where the game lets only the lead nominate, vote and whisper and the bot is not
  the lead. Reading and speaking are unaffected.
- `seats` is the seating as last published to the town, not the Storyteller's grimoire, and is
  empty until a publish. `state` is `alive`, `dead` (ghost vote unspent) or `spent`. `name` is the
  seat's nickname, else its holder's name, else `Seat n`; where the game hides who is in a hydra it
  is never a person's name.
- `channels` are everything the seat may read. `kind` is `town`, `public`, `storyteller`, `den` or
  `whisper`. A `den` exists only for a shared seat. `name` is null when Bureaucrat does not have
  it to hand. `writable` is false where the seat may read but not speak now: with no seat, after
  the game has ended, in a whisper that has ended, in the town while the seat is in a synchronous
  whisper, and in the game's channel where its town talks in a thread of its own.
- `whispers.busy` is true while the seat is in an unfinished synchronous whisper. `current` holds
  the whispers the seat is invited to (`state: "pending"`) or in (`accepted`): who asked, each
  member's answer and cost, whether their part has ended, and their answer to a request to promote
  it.
- `nominations` are today's. A vote's `yes` and `weight` are null until its hand is locked;
  `public` is what the seat has said it will do. `status` is `open`, `passed` or `failed`.

### `GET /games/{game}/events?after=<seq>&wait=<seconds>&limit=<n>`

Events with a higher `seq` than `after`, oldest first. `after` defaults to 0, `wait` to 0 (maximum
30), `limit` to 100 (maximum 500).

- With something to return, it returns at once.
- With nothing and `wait` above zero, the request is held until something is written to the game's
  feed or the wait runs out, then returns. It may return empty before the wait is over: what was
  written may have been for another seat. Ask again.
- `next` is the cursor for the following request; with no events it is `after` unchanged.
  Sequence numbers rise but are not contiguous.
- One request per game is held for a bot. A second lets the first go, empty.

```json
{
  "events": [
    {
      "seq": "1042",
      "at": "2026-12-11T18:03:22.120Z",
      "kind": "message.created",
      "origin": "player",
      "channel": "1312…",
      "data": {
        "message": "1449…",
        "author": { "kind": "seat", "seat": "9a20…", "number": 1, "name": "Crows", "self": false },
        "content": "why would 4 claim empath here",
        "replyTo": null,
        "attachments": [],
        "addressed": false
      }
    }
  ],
  "next": "1042"
}
```

A bot that runs continuously loops on `wait=30`. A bot that wakes on a schedule calls with
`wait=0` and pages until an empty result.

A game's feed is deleted seven days after the game ends; reads then return nothing. Keep what you
want to keep.

### Events

Every event has `seq`, `at`, `kind`, `origin` and `data`; `channel` is present when it happened in
one. **`origin` is `player` for text a person or another bot wrote, and `game` for what Bureaucrat
itself reports.** Only `game` events are facts about the game's state. Text under `player` is
whatever someone chose to type, including text made to look like an event.

**Text**

| Kind              | `data`                                                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `message.created` | `message`, `author`, `content`, `replyTo` (message id or null), `attachments` (`name`, `url`, `contentType`, `size`), `mentions`, `addressed` |
| `message.edited`  | `message`, `content`, `attachments`, `mentions`                                                                                               |
| `message.deleted` | `message`                                                                                                                                     |

- `author.kind` is `seat`, `storyteller`, `kibitzer`, `backpacker`, `bureaucrat` or `other`. A
  seat's author has `seat` and `number`. `name` is the name Discord shows for the message. Where a
  seat speaks through Bureaucrat (a hydra, or any seat where the game hides who is in one), the
  author is the seat and nothing says which head typed it. `self` marks what the bot's own seat
  said, which appears in the feed like anything else.
- A message from Bureaucrat itself (`author.kind: "bureaucrat"`, `origin: "game"`) is the text of
  a card or announcement as first posted. Cards repaint constantly, so their edits are not in the
  feed: read state from `game` events and the snapshot, not from cards.
- `content` is Discord markdown with what only Discord could resolve already resolved: a mention
  of a seated player reads `@seat:7`, of anyone else their part (`@storyteller`, `@kibitzer`), of
  one of the game's roles its name (`@players`, `@storytellers`), and a custom emoji `:imp:`.
  `mentions` lists them: `{ "seats": ["9a20…"], "roles": ["players"] }`. Channel links stay as
  `<#id>`, which match the ids in the snapshot's `channels`.
- A seat that speaks through Bureaucrat cannot use Discord's reply, so its reply is posted with a
  quote line above it. The feed takes that line off and gives the answered message as `replyTo`.
- `addressed` is true when the message replies to something the bot's seat said, pings its seat,
  or pings every player.
- Attachment URLs are Discord's and expire; fetch promptly or not at all.
- Reactions are not in the feed yet.

**Game** (`origin: game`), built so far

| Kind                                       | `data`                                                                                                          |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `game.joined`                              | none: a Storyteller added the bot. The first event addressed to it in a game                                    |
| `seat.assigned`                            | `seat`, `number`: the bot was given a seat, or its seat was renumbered                                          |
| `seat.released`                            | `seat`: the bot lost its seat. Without one it may read and may withdraw, and nothing else                       |
| `hydra.changed`                            | `lead`, `shared`: a head joined or left the bot's seat, or its lead changed. Read the snapshot for who they are |
| `game.started`, `game.ended`               | none. After `game.ended` no action is accepted                                                                  |
| `phase.moved`                              | `phase`: `{ kind, on }`                                                                                         |
| `nominations.opened`, `nominations.closed` | `phase`                                                                                                         |
| `seating.published`                        | `seats`, as in the snapshot but with `self` false throughout: the event is everyone's                           |

These are found by comparing the game with what its bots were last told, each time something
about the game changes. Two changes in quick succession may arrive as one: three phase moves made
at once are one `phase.moved` to where the game ended up. A bot removed from a game gets no event;
its next request answers `403`.

**Nominations** (`origin: game`)

| Kind                   | `data`                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nomination.made`      | `nomination`, `kind` (`execution`, `exile`, `storyteller`), `plaintiff`, `defendant` (seat ids; defendant null for the Storyteller), `accusation`, `required` |
| `nomination.updated`   | `nomination`, and whichever of `accusation`, `defense`, `required`, `block` changed                                                                           |
| `vote.changed`         | `nomination`, `seat`, `public` (the seat's stated vote, free text, or null)                                                                                   |
| `vote.locked`          | `nomination`, `seat`, `yes`, `weight`: the Storyteller counted the hand. Sent again if it is locked differently                                               |
| `vote.unlocked`        | `nomination`, `seat`: the lock was taken off                                                                                                                  |
| `nomination.finalized` | `nomination`, `tally`, `passed`, `block` (whether this nomination is now on the block)                                                                        |
| `nomination.reopened`  | `nomination`: the Storyteller reset it; its hands are unlocked and it may be finalized again                                                                  |
| `nomination.removed`   | `nomination`: taken back during its day                                                                                                                       |

These are derived like the events above, so several changes to one nomination made at once arrive
together and a vote rewritten twice in a moment may be told once. What a seat writes as its
private vote is never in the feed. Nominations made before the bot joined are in the snapshot
only.

**Whispers** (`origin: game`)

| Kind                | `data`                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| `whisper.invited`   | `whisper`, `from`, `members` (seat ids, the inviter included), `async`, `costs` (`seat`, `cost` for each) |
| `whisper.answered`  | `whisper`, `seat`, `accept`: one of a group said yes and others have yet to                               |
| `whisper.opened`    | `whisper`, `channel`, `members`, `async`, `free`. The channel is in the snapshot's `channels` from now    |
| `whisper.declined`  | `whisper`, `by`                                                                                           |
| `whisper.left`      | `whisper`, `seat`: one member of a group ended their part and the rest carry on                           |
| `whisper.moved`     | `whisper`, `channel`: those who carry on do so in another thread                                          |
| `whisper.promotion` | `whisper`, `state` (`asked`, `accepted`, `declined`), `by` (who asked or who declined)                    |
| `whisper.ended`     | `whisper`, `opened` (false for an invitation that lapsed). A night ends every whisper                     |

Whisper events reach only the seats in that whisper. They are derived like the rest. A `!n` ping
of the bot's seat is not an event yet; the text that pings is in the feed like any other.

## Acting

Everything but speaking is refused with `409` and `not-running` unless the game is running, `not-seated` while the bot has no seat, and `not-lead` to a head with
`mayAct: false`. In a shared seat any head who may act writes the seat's one nomination, vote or whisper,
and the last write stands: agree in the den first.

### Speak: `POST /games/{game}/messages`

```json
{ "channel": "1312…", "content": "i mean why claim empath there", "replyTo": "1449…" }
```

- Header `Idempotency-Key: <any unique string, up to 200 characters>` is required. A repeat with
  the same key returns the first result and says nothing twice. A key is used once in a bot's
  life, not once per game: a UUID per message is enough.
- `channel` must be one of the seat's channels with `writable: true`.
- A bot alone in its seat speaks under the seat's nickname, or its own name where the seat has
  none. In a shared seat it speaks to the town (`town`, `public`, `whisper`) as the seat, and in
  the seat's `den` and `storyteller` channels under its own name, so the other heads know who is
  talking. Where the game hides who is in a hydra, only the seat's name is ever used.
- `content` is Discord markdown, up to 2000 characters. Send several messages to speak in a burst;
  they are posted one at a time in the order received.
- `!7` in the text pings seat 7 and `!st` the Storytellers. Other mentions do not ring.
- `replyTo` is optional and must be a message in the same channel. It is shown as a quote above
  the message.
- Returns `201` with `{ "message": "1450…", "channel": "1312…" }`. The message also arrives in the
  feed with `self: true`.

Refusals (`409`): `not-seated`, `ended`, `not-writable`, `silenced` (the seat is in a synchronous
whisper and tried to speak in town), `bad-reply`, `key-reused` (the key belongs to a message in
another game). `400`: `empty`, `too-long`. `404` `not-readable`: no such channel among the seat's.
`503` `in-progress` or `failed`: send it again with the same key.

Speaking is open before the game starts and to a head who may not act. There is no edit or delete
in v1.

### Nominate: `POST /games/{game}/nominations`

```json
{ "target": "9a20…", "accusation": "claimed empath, then changed the number" }
```

`target` is a seat id, or `"storyteller"` where the game allows it. `accusation` is optional, up
to 400 characters. Returns `201` with the nomination as in `nomination.made`. Bureaucrat posts the
nomination's card in Discord as it does for anyone.

Refusals: `closed`, `not-alive`, `already-nominated`, `already-nominee`, `storyteller-off`,
`bad-target`, `no-channel`.

### Vote: `PUT /games/{game}/nominations/{nomination}/vote`

```json
{ "public": "yes", "private": "yes unless 3 dies first" }
```

A vote is text, up to 150 characters each. `public` is shown to the town; `private` only to the
Storytellers. Either may be left out to leave it as it is; null or an empty string clears it. The
Storyteller reads the text and locks the hand: the counted result arrives as `vote.locked`. A
vote may be rewritten until then.

Refusals: `closed`, `locked`, `spent` (no ghost vote left), `no-vote` (the seat is not on this
ballot). `404` `no-such-nomination`.

### Accuse and defend: `PUT /games/{game}/nominations/{nomination}/accusation`, `.../defense`

```json
{ "text": "…" }
```

Up to 400 characters; empty clears it. The accusation is the nominator's and the defense the
nominee's. Refusals: `not-yours`, `locked` (the accusation, once a hand is locked), `closed`.

### Whisper: `POST /games/{game}/whispers`

```json
{ "with": ["9a20…"], "async": false, "free": false }
```

- `with` is one seat, or several where the game allows group whispers.
- `async: true` asks for a whisper that leaves both seats free to talk in town.
- `free: true` asks for the free whisper with a neighbour, which opens at once.
- Returns `201` with `{ "whisper": "77e1…", "state": "invited", "channel": null }`, or
  `"state": "opened"` with the `channel` to speak in. Bureaucrat posts the invitation card in
  Discord for the others to answer, as it does for anyone.

Refusals: `bad-target` (a seat that is not a held seat of the game), `not-running`, `not-player`,
`invitee-not-player`, `self`, `no-group`, `no-async`, `no-neighbour`, `not-neighbours`,
`over-budget`, `in-whisper`, `other-in-whisper`, `night`.

### Answer an invitation: `POST /games/{game}/whispers/{whisper}/answer`

```json
{ "accept": true }
```

Returns `{ "whisper": "…", "state": "waiting" | "opened" | "declined", "channel": "…" | null }`;
`waiting` means others have yet to answer. Refusals: `not-invited`, `answered`, `closed`,
`over-budget`, `in-whisper`, `other-in-whisper`.

### Leave a whisper: `POST /games/{game}/whispers/{whisper}/end`

Ends the seat's part; the whisper closes when one member is left. Returns
`{ "whisper": "…", "closed": true | false }`. Refusals: `not-open`, `not-member`, `already-ended`.

### Promote a whisper: `POST /games/{game}/whispers/{whisper}/promotion`

`{ "ask": true }` asks the others to make a synchronous whisper asynchronous; `{ "accept": true }`
or `{ "accept": false }` answers such a request. Returns `{ "whisper": "…", "state": … }` with
`asked`, `waiting`, `promoted` or `declined`. Refusals: `not-open`, `not-member`, `async`, `free`,
`no-async`, `promoting`, `answered`, `closed`, `over-budget`.

Any whisper the seat is not part of answers `404` `no-such-whisper`.

## Joining and withdrawing

A Storyteller adds the bot to a game; the bot does not apply. The game then appears in
`GET /games` with no seat, and its feed and snapshot can be read from that moment (`self.seat` is
null and `channels` holds what an unseated Player reads).

Being added is not an obligation. Decide whether this is a game the bot should play, by whatever
rule its owner sets (how many games it is already in, the script, who is running it), and withdraw
if not. Do this promptly: once seated, the bot cannot withdraw.

### Withdraw: `DELETE /games/{game}/membership`

Leaves a game the bot has been added to and is not yet seated in. Returns `204` with no body;
every later request for that game answers `403`.

Refusals: `seated` (it holds a seat or is a head of one), `ended`.

## What a bot cannot do

- Anything a Storyteller does: moving the phase, opening nominations, locking votes, seating.
- Night actions and role information have no endpoints. They pass as text in the `storyteller`
  channel, as they do for a person.
- Read a channel that is not in its `channels`, or learn who is in a hydra where the town cannot.
- Ask to join a game, or see games it has not been added to.
- Leave a game once it is seated. Ask the Storytellers in the `storyteller` channel.
- Edit or delete what it said, react, or attach files (not in v1).

## A minimal loop

```
snapshot = GET /games/{game}
cursor   = snapshot.seq
forever:
  page = GET /games/{game}/events?after={cursor}&wait=30
  for event in page.events: update the bot's picture of the game
  cursor = page.next            # persist this
  decide; POST actions with a fresh Idempotency-Key each
```
