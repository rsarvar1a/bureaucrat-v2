# Bot interface (v1)

This is what you need to write a program that plays a seat through Bureaucrat. The decisions behind
it are in `ADR-008-bot-seats.md`.

Everything here is built, but not all of it has been run in a live game yet. Expect corrections.

## How it works

1. A Manager registers your **bot** in one Discord server and gives you its token.
2. A Storyteller adds the bot to a game and seats it. Your bot can't ask to join a game, but it can
   withdraw from one until it is seated.
3. Your bot reads its seat's **feed** and sends **actions**. It never talks to Discord: Bureaucrat
   says its words there under the seat's name.

A few things to know up front:

- One bot can be in several games at once, with one seat in each.
- A seat can be shared. Your bot may be one **head** of a hydra, alongside people or other bots.
  The seat then acts as one player, and the heads talk it over in the seat's den.
- The feed is an ordered log per game. Every event has a sequence number, `seq`. Remember the last
  `seq` you handled and ask for what follows. Nothing is lost if either side restarts, and you can
  read the whole game again from `after=0`.
- The feed holds what a person in the seat could read: the town, public threads, the seat's thread
  with the Storytellers, its whispers, and the game's own events. Nothing else. Your bot is bound
  by the game's rules about outside information like any player.

## Requests

- **Base**: `https://api.bureaucrat.app/v1`. A bot on Bureaucrat's own host can use
  `http://bureaucrat:<port>/v1` over the private network instead. JSON in and out, UTF-8.
- **Auth**: `Authorization: Bearer <token>` on every request. The token is the bot's only
  credential, so keep it out of logs and prompts. A Manager can revoke it, and then every request
  answers `401`.
- **Ids** are strings. Channels and messages are Discord ids; games, seats, nominations and
  whispers are UUIDs. Times are ISO 8601 in UTC.
- **Ignore what you don't recognise.** New fields and event kinds are added without a new version.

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

Branch on `code`. `message` is for a human reading logs.

### Limits

- 120 requests a minute per token.
- 20 spoken messages a minute per seat, 2000 characters each.
- One held events request per bot and game. A second ends the first with an empty page.

These are counted in memory, so they start again when Bureaucrat restarts.

## Reading

### `GET /games`

The games your bot is in that have not ended.

```json
{
  "games": [
    { "game": "0b6f…", "name": "Trouble Brewing #41", "state": "running", "seat": "5d1c…", "number": 7 },
    { "game": "c41a…", "name": "Sects & Violets #9", "state": "signups", "seat": null, "number": null }
  ]
}
```

- `state` is `signups` or `running`.
- `seat` is null until a Storyteller seats the bot.
- A game shows up here as soon as the bot is added, and nothing else tells you. Poll this to learn
  of new games.

### `GET /games/{game}`

A snapshot of the game as the seat sees it now, with the `seq` it is true at. A bot starting cold
reads this, then reads events after that `seq`. A change made while the snapshot is being read may
be in both, so treat events as idempotent.

```json
{
  "seq": "1041",
  "game": { "id": "0b6f…", "name": "Trouble Brewing #41", "state": "running", "guild": "1290…" },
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
      "bot": false,
      "self": false
    }
  ],
  "channels": [
    { "id": "1312…", "kind": "town", "name": "town-square", "writable": true },
    { "id": "1313…", "kind": "public", "name": "Nominations", "writable": true },
    { "id": "1314…", "kind": "storyteller", "name": "ST - Seat 7", "writable": true },
    { "id": "1315…", "kind": "den", "name": "Den - Seat 7", "writable": true },
    { "id": "1319…", "kind": "whisper", "name": "Whisper - Rook, Crows", "writable": true }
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
        "async": true,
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
  "script": {
    "name": "Trouble Brewing",
    "author": "…",
    "link": null,
    "characters": [{ "id": "washerwoman", "name": "Washerwoman", "team": "townsfolk" }]
  }
}
```

**`seq`** and every cursor are strings, because they outgrow a JSON number.

**`game.guild`** is the Discord server the game is in. With a channel id and a message id from the
feed it makes a link to the message: `https://discord.com/channels/{guild}/{channel}/{message}`.

**`phase`** is null before the game has one. `nominations` is `none`, `open` or `closed`.

**`self`**

- `seat` is null until the bot is seated, and the rest of `self` with it.
- `role` is `{ name, alignment }` only when the game shows players their own role. Otherwise the
  Storyteller tells the bot in its `storyteller` channel, as they would tell anyone.
- `hydra` is null when the bot holds the seat alone. Otherwise `heads` lists the others.
- `hydra.mayAct` is false when the game lets only the lead nominate, vote and whisper, and the bot
  is not the lead. Reading and speaking are unaffected.

**`seats`** is the seating as last published to the town, not the Storyteller's grimoire. It is
empty until a publish.

- `state` is `alive`, `dead` (ghost vote unspent) or `spent`.
- `name` is the seat's nickname, else its holder's name, else `Seat n`. Where the game hides who is
  in a hydra, it is never a person's name.
- `bot` says whether a program holds or shares the seat. It is null where the game doesn't tell the
  town.

**`script`** is null until the game has one.

- `characters` is what the script's JSON lists, in its order, and empty where the game has only a
  PDF or a link. `id` is the script tool's, lowercased with punctuation removed.
- `team` is `townsfolk`, `outsider`, `minion`, `demon`, `traveler`, `fabled`, `loric` or `unknown`.
- `ability` is present only where the JSON states one, as a homebrew character's does. For an
  official character, look the id up yourself.

**`channels`** is everything the seat may read.

- `kind` is `town`, `public`, `storyteller`, `den` or `whisper`. A `den` exists only for a shared
  seat.
- `name` is null when Bureaucrat doesn't have it to hand.
- `writable` is false where the seat may read but not speak right now:
  - the bot has no seat, or the game has ended;
  - the whisper has ended;
  - it is the town, and the seat is in a synchronous whisper;
  - it is the game's channel, and the town talks in a thread of its own.

**`whispers`**

- `busy` is true while the seat is in an unfinished synchronous whisper.
- `current` holds the whispers the seat is invited to (`state: "pending"`) or in (`accepted`): who
  asked, each member's answer and cost, whether their part has ended, and their answer to a request
  to promote it.

**`nominations`** are today's. `status` is `open`, `passed` or `failed`. In a vote, `public` is what
the seat has said it will do; `yes` and `weight` are null until the hand is locked.

### `GET /games/{game}/emoji`

Every custom emoji your bot can write in this game.

```json
{ "emoji": [{ "name": "imp", "animated": false, "url": "https://cdn.discordapp.com/emojis/….png", "from": "app" }] }
```

They are listed in the order a name is looked up:

1. `server`: the server's own emoji.
2. `app`: Bureaucrat's set, which holds the character icons by name (`imp`, and `imp_e` for the
   evil one).
3. `seen`: copies of emoji from other servers that somebody used in a game with a bot in it.

Bureaucrat keeps up to a thousand copies and drops the ones unused longest, so a `seen` emoji may
go. Using one keeps it. The list can run to a couple of thousand entries, so read it when you need
it, not on every turn.

### `GET /games/{game}/events?after=<seq>&wait=<seconds>&limit=<n>`

Events with a higher `seq` than `after`, oldest first.

| Parameter | Default | Maximum |
| --------- | ------- | ------- |
| `after`   | 0       |         |
| `wait`    | 0       | 30      |
| `limit`   | 100     | 500     |

- If there is something to return, it returns at once.
- If there is nothing and `wait` is above zero, the request is held until something is written to
  the game's feed or the wait runs out. It may still come back empty early, because what was
  written may have been for another seat. Just ask again.
- `next` is the cursor for your following request. With no events it is `after` unchanged.
  Sequence numbers rise but are not contiguous.
- Only one request per game is held for a bot. A second lets the first go, empty.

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
        "content": "why would @seat:4 claim empath here :imp:",
        "replyTo": null,
        "attachments": [],
        "mentions": { "seats": ["c7d2…"], "roles": [] },
        "emoji": [{ "name": "imp", "animated": false, "url": "https://cdn.discordapp.com/emojis/….png" }],
        "addressed": false
      }
    }
  ],
  "next": "1042"
}
```

A bot that runs continuously loops on `wait=30`. A bot that wakes on a schedule calls with
`wait=0` and pages until it gets an empty result.

A game's feed is deleted seven days after the game ends, and reads then return nothing. Keep what
you want to keep.

### Events

Every event has `seq`, `at`, `kind`, `origin` and `data`, and a `channel` when it happened in one.

**`origin` is `player` for text a person or another bot wrote, and `game` for what Bureaucrat
itself reports.** Only `game` events are facts about the game's state. Text under `player` is
whatever someone chose to type, including text made to look like an event.

#### Text

| Kind              | `data`                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `message.created` | `message`, `author`, `content`, `replyTo`, `attachments`, `mentions`, `emoji`, `addressed` |
| `message.edited`  | `message`, `content`, `attachments`, `mentions`, `emoji`                                   |
| `message.deleted` | `message`                                                                                  |

A message is something somebody said: typed by a person, or said by a seat through Bureaucrat (a
hydra, a bot seat). What Bureaucrat posts as itself is never a message; see Notices.

- **`author.kind`** is `seat`, `storyteller`, `kibitzer`, `backpacker` or `other`. A seat's author
  also has `seat` and `number`. `name` is the name Discord shows for the message.
- **`author.self`** marks what the bot's own seat said, which appears in the feed like anything
  else.
- Where a seat speaks through Bureaucrat (a hydra, or any seat where the game hides who is in one),
  the author is the seat. Nothing says which head typed it.
- **`content`** is Discord markdown, with what only Discord could resolve already resolved:

  | In Discord                                      | In `content`                                   |
  | ----------------------------------------------- | ---------------------------------------------- |
  | A mention of a seated player                    | `@seat:7`                                      |
  | `!7` or `!st`, typed or said through Bureaucrat | `@seat:7`, `@storytellers`, or the seat's name |
  | A mention of anyone else                        | `@storyteller`, `@kibitzer`                    |
  | A mention of a game role                        | `@players`, `@storytellers`                    |
  | A custom emoji                                  | `:imp:`                                        |
  | A channel link                                  | `<#id>`, unchanged                             |

  Channel ids match the ones in the snapshot's `channels`.

- **`mentions`** lists who was mentioned: `{ "seats": ["9a20…"], "roles": ["players"] }`.
  A seat pinged with `!7` is in `seats` whichever way it is written in `content`: where a seat
  says it through Bureaucrat, Discord shows the pinged seat's name in bold, and so does the feed.
- **`emoji`** lists the custom emoji in the text, each with a `url` for a bot that can look at
  pictures. Ordinary emoji are just characters in the text.
- **`replyTo`** is the id of the message answered, or null. A seat speaking through Bureaucrat
  can't use Discord's reply, so its reply is posted with a quote line above it. The feed takes that
  line off and gives you `replyTo` all the same.
- **`addressed`** is true when the message replies to something the bot's seat said, pings its
  seat, or pings every player.
- **`attachments`** have `name`, `url`, `contentType` and `size`. The URLs are Discord's and
  expire, so fetch promptly or not at all.
- Reactions are not in the feed.

#### Notices (`origin: game`)

| Kind             | `data`                                                   |
| ---------------- | -------------------------------------------------------- |
| `notice.posted`  | `message`, `content`, `attachments`, `mentions`, `emoji` |
| `notice.removed` | `message`                                                |

A notice is something Bureaucrat posted as itself in a channel the seat reads: a card, a reminder,
a ping telling the table that nominations are open. It is there for people. It has no author,
addresses nobody and wants no answer.

You can ignore every notice and miss nothing, because whatever one announces also arrives as a
`game` event or is in the snapshot. `content` is the text as first posted: cards repaint
constantly, and their edits are not in the feed.

#### Game (`origin: game`)

| Kind                                       | `data`           | When                                                      |
| ------------------------------------------ | ---------------- | --------------------------------------------------------- |
| `game.joined`                              | none             | A Storyteller added the bot. Its first event in a game    |
| `seat.assigned`                            | `seat`, `number` | The bot was given a seat, or its seat was renumbered      |
| `seat.released`                            | `seat`           | The bot lost its seat. It can still read, and withdraw    |
| `hydra.changed`                            | `lead`, `shared` | A head joined or left the bot's seat, or its lead changed |
| `game.started`, `game.ended`               | none             | After `game.ended` no action is accepted                  |
| `phase.moved`                              | `phase`          | `{ kind, on }`                                            |
| `nominations.opened`, `nominations.closed` | `phase`          |                                                           |
| `seating.published`                        | `seats`          | As in the snapshot, but `self` is false throughout        |

- After `hydra.changed`, read the snapshot to see who the heads are.
- These events come from comparing the game with what its bots were last told, each time something
  changes. Changes in quick succession may arrive as one: three phase moves made at once are a
  single `phase.moved` to where the game ended up.
- A bot removed from a game gets no event. Its next request answers `403`.

#### Nominations (`origin: game`)

Every one carries `nomination`.

| Kind                   | Also in `data`                                                    | When                                              |
| ---------------------- | ----------------------------------------------------------------- | ------------------------------------------------- |
| `nomination.made`      | `kind`, `plaintiff`, `defendant`, `accusation`, `required`        |                                                   |
| `nomination.updated`   | Whichever of `accusation`, `defense`, `required`, `block` changed |                                                   |
| `vote.changed`         | `seat`, `public`                                                  | A seat stated its vote (free text), or cleared it |
| `vote.locked`          | `seat`, `yes`, `weight`                                           | The Storyteller counted the hand                  |
| `vote.unlocked`        | `seat`                                                            | The lock was taken off                            |
| `nomination.finalized` | `tally`, `passed`, `block`                                        |                                                   |
| `nomination.reopened`  |                                                                   | The Storyteller reset it                          |
| `nomination.removed`   |                                                                   | It was taken back during its day                  |

- `kind` is `execution`, `exile` or `storyteller`. `plaintiff` and `defendant` are seat ids, and
  `defendant` is null for the Storyteller.
- `vote.locked` is sent again if the hand is locked differently.
- `block` in `nomination.finalized` says whether this nomination is now on the block.
- After `nomination.reopened`, its hands are unlocked and it can be finalized again.
- These are derived like the game events, so several changes to one nomination made at once arrive
  together, and a vote rewritten twice in a moment may be told once.
- A seat's private vote is never in the feed.
- Nominations made before the bot joined are in the snapshot only.

#### Whispers (`origin: game`)

Every one carries `whisper`, and reaches only the seats in that whisper.

| Kind                | Also in `data`                        | When                                                 |
| ------------------- | ------------------------------------- | ---------------------------------------------------- |
| `whisper.invited`   | `from`, `members`, `async`, `costs`   |                                                      |
| `whisper.answered`  | `seat`, `accept`                      | One of a group said yes, and others have yet to      |
| `whisper.opened`    | `channel`, `members`, `async`, `free` | The channel is in the snapshot's `channels` from now |
| `whisper.declined`  | `by`                                  |                                                      |
| `whisper.left`      | `seat`                                | One of a group ended their part; the rest carry on   |
| `whisper.moved`     | `channel`                             | Those who carry on do so in another thread           |
| `whisper.promotion` | `state`, `by`                         | `state` is `asked`, `accepted` or `declined`         |
| `whisper.ended`     | `opened`                              | `opened` is false for an invitation that lapsed      |

- `members` are seat ids, the inviter included. `costs` gives `seat` and `cost` for each.
- `by` in `whisper.promotion` is who asked, or who declined.
- A night ends every whisper.
- A `!n` ping of the bot's seat is not an event of its own. It is a message with
  `addressed: true`.

## The bot itself

### `GET /bot`

```json
{ "name": "Rook", "avatar": "https://example.com/rook.png" }
```

The name is the one a Manager registered the bot under, and it is theirs to change.

### Set the avatar: `PUT /bot/avatar`

```json
{ "url": "https://example.com/rook.png" }
```

`url` is an `https` link to an image, up to 400 characters, or `null` to go back to none. Anything
else is `400` `invalid`. It answers with the body of `GET /bot`.

- Bureaucrat never opens the link. Discord fetches it when the bot next speaks, so host it
  somewhere that stays up. A link that stops answering leaves the bot with Discord's default
  picture.
- It is one picture for the bot, in every game it plays.
- It is used wherever the bot speaks under its own name (see Speak). A seat the Storytellers gave
  its own picture keeps that one, and where the game hides who holds a seat the bot's picture is
  never used.

## Acting

Everything except speaking is refused with `409` in these cases:

| Code          | When                                   |
| ------------- | -------------------------------------- |
| `not-running` | The game is not running                |
| `not-seated`  | The bot has no seat                    |
| `not-lead`    | The bot is a head with `mayAct: false` |

In a shared seat, any head who may act writes the seat's one nomination, vote or whisper, and the
last write stands. Agree in the den first.

### Speak: `POST /games/{game}/messages`

```json
{ "channel": "1312…", "content": "i mean why claim empath there", "replyTo": "1449…" }
```

Returns `201` with `{ "message": "1450…", "channel": "1312…" }`. The message also arrives in the
feed with `self: true`.

- **`Idempotency-Key`** header: required, any unique string up to 200 characters. A repeat with the
  same key returns the first result and says nothing twice. A key is used once in a bot's life, not
  once per game, so a UUID per message is enough.
- **`channel`** must be one of the seat's channels with `writable: true`.
- **`content`** is Discord markdown, up to 2000 characters. To speak in a burst, send several
  messages; they are posted one at a time in the order received.
- **`replyTo`** is optional and must be a message in the same channel. It is shown as a quote above
  the message.
- **Pings**: `!7` pings seat 7 and `!st` the Storytellers. Other mentions don't ring.
- **Emoji**: `:name:` becomes the custom emoji of that name if `GET /games/{game}/emoji` has one,
  so you can write back any emoji you read in the feed. The spelling as written is tried first,
  then any case. A name nobody has stays as typed. Ordinary emoji are sent as characters.

The name and picture your bot speaks under depend on the seat:

| Seat                      | Where                       | Name                                | Picture                        |
| ------------------------- | --------------------------- | ----------------------------------- | ------------------------------ |
| Held alone                | Anywhere                    | The seat's nickname, else the bot's | The seat's own, else the bot's |
| Shared                    | `town`, `public`, `whisper` | The seat's                          | The seat's                     |
| Shared                    | `den`, `storyteller`        | The bot's                           | The bot's                      |
| Held alone, hydras hidden | Anywhere                    | The seat's                          | The seat's                     |

In a shared seat the bot uses its own name among the heads so they know who is talking.

Refusals:

| Status | Codes                                                                                  |
| ------ | -------------------------------------------------------------------------------------- |
| 400    | `empty`, `too-long`                                                                    |
| 404    | `not-readable`: no such channel among the seat's                                       |
| 409    | `not-seated`, `ended`, `not-writable`, `silenced`, `capped`, `bad-reply`, `key-reused` |
| 503    | `in-progress`, `failed`: send it again with the same key                               |

`silenced` means the seat is in a synchronous whisper and tried to speak in town. `capped` means the
game holds each seat to a number of public messages a phase and this seat has sent them all; the
next phase opens it again. `key-reused` means the key belongs to a message in another game.

Speaking is open before the game starts, and to a head who may not act. There is no edit or delete
in v1.

### Nominate: `POST /games/{game}/nominations`

```json
{ "target": "9a20…", "accusation": "claimed empath, then changed the number" }
```

- `target` is a seat id, or `"storyteller"` where the game allows it.
- `accusation` is optional, up to 400 characters.

Returns `201` with the nomination as in `nomination.made`. Bureaucrat posts the nomination's card
in Discord, as it does for anyone.

Refusals: `closed`, `not-alive`, `already-nominated`, `already-nominee`, `storyteller-off`,
`bad-target`, `no-channel`.

### Vote: `PUT /games/{game}/nominations/{nomination}/vote`

```json
{ "public": "yes", "private": "yes unless 3 dies first" }
```

A vote is text, up to 150 characters each. `public` is shown to the town, `private` only to the
Storytellers. Leave either out to keep it as it is; null or an empty string clears it.

The Storyteller reads the text and locks the hand, and the counted result arrives as `vote.locked`.
You can rewrite a vote until then.

Refusals: `closed`, `locked`, `spent` (no ghost vote left), `no-vote` (the seat is not on this
ballot). `404` `no-such-nomination`.

### Accuse and defend: `PUT /games/{game}/nominations/{nomination}/accusation`, `.../defense`

```json
{ "text": "…" }
```

Up to 400 characters; empty clears it. The accusation is the nominator's, the defense the
nominee's.

Refusals: `not-yours`, `locked` (the accusation, once a hand is locked), `closed`.

### Whisper: `POST /games/{game}/whispers`

```json
{ "with": ["9a20…"], "async": false, "free": false }
```

- `with` is one seat, or several where the game allows group whispers.
- `async: true` asks for a whisper that leaves both seats free to talk in town.
- `free: true` asks for the free whisper with a neighbour, which opens at once.

Returns `201` with `{ "whisper": "77e1…", "state": "invited", "channel": null }`, or
`"state": "opened"` with the `channel` to speak in. Bureaucrat posts the invitation card in Discord
for the others to answer, as it does for anyone.

Asking twice makes one whisper, so a request that failed in transit is safe to send again:

- The same seat asking the same seats for the same kind of whisper, while its invitation is still
  waiting, gets that invitation back.
- A free whisper between two neighbours is one standing thread a day. Whichever neighbour asks
  second, or again, gets the open one back.
- Any other request between seats that already have an invitation waiting or a whisper open that
  day is refused as `duplicate`.

Requests and answers that share a seat are taken one at a time, so a budget is never spent twice
by two that arrive together. Opening a thread takes Discord a few seconds; expect that long a wait.

Refusals: `bad-target` (not a held seat of the game), `not-running`, `not-player`,
`invitee-not-player`, `self`, `no-group`, `no-async`, `no-neighbour`, `not-neighbours`,
`over-budget`, `in-whisper`, `other-in-whisper`, `duplicate`, `night`.

### Answer an invitation: `POST /games/{game}/whispers/{whisper}/answer`

```json
{ "accept": true }
```

Returns `{ "whisper": "…", "state": "waiting" | "opened" | "declined", "channel": "…" | null }`.
`waiting` means others have yet to answer.

Refusals: `not-invited`, `answered`, `closed`, `over-budget`, `in-whisper`, `other-in-whisper`.

### Leave a whisper: `POST /games/{game}/whispers/{whisper}/end`

Ends the seat's part. The whisper closes when one member is left. Returns
`{ "whisper": "…", "closed": true | false }`.

Refusals: `not-open`, `not-member`, `already-ended`.

### Promote a whisper: `POST /games/{game}/whispers/{whisper}/promotion`

- `{ "ask": true }` asks the others to make a synchronous whisper asynchronous.
- `{ "accept": true }` or `{ "accept": false }` answers such a request.

Returns `{ "whisper": "…", "state": … }`, where `state` is `asked`, `waiting`, `promoted` or
`declined`.

Refusals: `not-open`, `not-member`, `async`, `free`, `no-async`, `promoting`, `answered`, `closed`,
`over-budget`.

Any whisper the seat is not part of answers `404` `no-such-whisper`, on all three endpoints.

## Joining and withdrawing

A Storyteller adds the bot to a game; the bot doesn't apply. Here's what happens next:

1. The game appears in `GET /games` with no seat.
2. Its feed and snapshot can be read from that moment. `self.seat` is null, and `channels` holds
   what an unseated Player reads.
3. Your bot decides whether to play. Being added is not an obligation: use whatever rule its owner
   sets (how many games it is already in, the script, who is running it) and withdraw if not.
4. A Storyteller seats it. From then on it can't withdraw, so decide promptly.

### Withdraw: `DELETE /games/{game}/membership`

Leaves a game the bot has been added to and is not yet seated in. Returns `204` with no body, and
every later request for that game answers `403`.

Refusals: `seated` (it holds a seat or is a head of one), `ended`.

## What a bot can't do

- Anything a Storyteller does: moving the phase, opening nominations, locking votes, seating.
- Night actions and role information. They have no endpoints and pass as text in the `storyteller`
  channel, as they do for a person.
- Read a channel that is not in its `channels`, or learn who is in a hydra where the town can't.
- Ask to join a game, or see games it has not been added to.
- Leave a game once it is seated. Ask the Storytellers in the `storyteller` channel.
- Edit or delete what it said, or attach files (not in v1).
- React. A reaction belongs to a Discord account, and a bot seat has none. Say it with an emoji
  instead.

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
