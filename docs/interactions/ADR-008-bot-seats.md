# ADR-008: Bot seats

## Status

Accepted (2026-12-11). Every slice of the build order is built, but for the wake ping of slice 8. The protocol a bot author writes
against is `bot-interface.md`, beside this file.

## Context

A seat should be playable by a program running somewhere else. Bureaucrat gives it what its seat
may read and a way to do what a player does; the program brings its own understanding of the game
and writes its own words. The Clocktower bot is a separate project and knows Bureaucrat only
through this interface.

What exists today, and what does not:

- A seat's occupant is `Participant.member`, a non-null Discord user id. `/player add` refuses bot
  accounts and the relay ignores what one types.
- A seat can already speak as something other than a person: `speakAs` (`games/hydra/relay.ts`)
  says text through the game's webhook under `Seating.nickname` and `Seating.avatar`, from ids and
  plain text. Where splits are hidden every held seat speaks this way (`speaksAsSeat`).
- Bureaucrat keeps no messages as they arrive. `onMessageCreate` feeds the hydra relay and nothing
  else; `ExportMessage` is filled when a game is exported.
- Game changes are announced as view labels in the `Subscription` table (`notifyContexts`), which
  only a Discord message can listen to. Some changes announce nothing (`answerInvitation`,
  `openNominations`) and a phase move raises only the broad `game::<id>::changed`.
- The process listens on no port. Prod is reached over SSH.
- Longform games run for days or weeks, and the bot restarts on every deploy and `.env` change.

## Decision

### A bot is a virtual Player

- A **bot** is a registered program, not a Discord account: `Bot(id, guild, name, avatar, member,
tokenHash, createdBy, retiredAt)`. A Manager registers one in `/admin config` (the Bots tab) and
  is shown its token once. The token is 32 random bytes; only its SHA-256 is stored. A new token
  replaces the old; retiring a bot voids its token and offers it to no new game, and its row stays
  for the games it played.
- A bot in a game is an ordinary `Participant` with role `Player`, seated through `Seating.player`
  like anyone. Seating, votes, nominations, whisper budgets and thread tags then need no second
  path.
- `Participant.member` stays non-null. A bot's `member` is a **synthetic id below 2^22**, a range
  no Discord snowflake falls in (the timestamp bits would be zero). `isVirtual(member)` is that
  comparison and nothing more.
- The sites that call Discord for a member ask `isVirtual` first and skip the call, keeping the
  row: `joinAlone`/`leaveAlone` (`games/membership.ts`), `setRole` (`games/roles.ts`),
  `applyMemberOverwrite` (`games/member-overwrite.ts`). Sites that render a member (`namer`,
  `displayNames`, raw `<@id>`) render the bot's name. A virtual member is never pinged.
- A bot comes into a game only by a Storyteller's hand (Joining, below), and is then seated like
  any Player, alone or as a head.
- The seat speaks through `speakAs` with a new `via` value (`api`); `ProxiedMessage.author` is the
  bot's member. A bot may also speak in its own ST thread, which `destinationsFor`
  (`hydra/speak.ts`) leaves out for hydras: for a hydra that thread is private talk among heads,
  for a bot it is the only way to reach the Storytellers.
- Where splits are hidden a seat held by bots alone gets no den and no booths. It reads the whisper
  and town threads themselves, which no person in the game could, and it is recorded as a member of
  them.

### A bot as a head

A bot may be one head of a hydra with people, or with other bots. It is a `SeatHead` (or the lead)
like any head, added from the Heads pane or `/hydra`, and everything in ADR-007 holds for it:
`principalOf` resolves it to the lead, `barredHead` bars it where the lead alone acts, and
`swapLead` may make it the lead.

- It reads what the seat reads, and the seat's den and ST thread, which `joinThreads` already
  records for every head.
- It has two voices. In the town, a public thread or a whisper it speaks **as the seat**, through
  `speakAs`, as a head does from the den. In the den and the ST thread it speaks **as itself**,
  by the same webhook under the bot's own name, so the other heads know which of them said it. The
  relay already ignores webhook messages, so nothing it says in the den is said aloud by mistake.
- The Speak card and `Mouthpiece` are the people's way of choosing where to speak; a bot names the
  channel in its request and has no use for either.
- Where splits are hidden the hydra's booths exist for its people. The bot reads the main threads
  through the feed, which shows it the same seats' words the booths echo.
- The other heads see that one of them is a bot whatever `botDisclosure` says; the setting is about
  the town.

### Joining and withdrawing

A bot never asks to join a game. If it could, every bot registered in a server would be in every
game. There is no listing of games for bots and no signup endpoint.

- A Storyteller adds a registered bot as a Player from the Signups tab of the game's configuration
  (`gsignups`), which calls `addMember` (`games/members.ts`) with the bot's member, as
  `/player add` does for a person. The picker offers the server's bots beside its members.
- The bot may refuse. It is given what `/signups withdraw` gives a person: a Player not yet seated,
  and not a head, may leave the game. Whether a game is one the bot should play is its owner's
  rule to write, so being added is an invitation the bot can turn down, not a conscription.
- Once seated the way out is the Storyteller's, as it is for a person.
- The command's logic is inline today (`commands/signups/withdraw.cmd.ts`). It becomes a function
  in `games/signups.ts` with typed reasons, called by the command and by the interface.
- A game's feed begins for a bot when it is added, not when it is seated, so that it can read what
  it is being asked into before deciding.

### Disclosure

- A bot is marked (🤖) wherever it is written by name: `namer`, `mentions` and a seat picker's
  label all do it, so no view has to remember. There is no setting to take that mark off. A
  webhook message carries Discord's APP tag, so where people post as themselves a bot seat is
  recognisable whatever the bot says of it, and a setting that pretended otherwise would only
  mislead the Storyteller who trusted it.
- Where the game hides who is in a hydra, no seat's holder is named and every seat speaks by
  webhook, so there a bot can pass unnoticed. `GameSettings.botsShown` (Configuration → Seating,
  on by default) decides that one case: on, a masked seat a bot holds or shares still carries the
  mark (`masker`'s second argument, read through `maskFor`); off, nothing tells the town.
- The Storytellers and Kibitzers always know: they are shown names.
- The interface says the same to a bot about the other seats (`seats[].bot`: true, false, or null
  where the town is not told).

### The feed is a log, read by cursor

- `FeedEvent(game, seq, kind, origin, scope, payload, createdAt)`, `seq` rising per game with no
  reuse. Rows are written only for a game with a bot seated.
- **Scope** says who may read a row: a channel or thread, one seat, or the whole game.
- Two producers:
  - Discord text: create, edit and delete in the game channel and its managed threads, from the
    handlers in `impl/discord/handlers/` (`feed/text.ts`). Recording comes after the relay has
    dealt with a message, so what it took away and said again is recorded once, as the seat's.
    What a Player types under their own name where the town reads, in a game that hides its
    splits, is never recorded (`recordsTyped`): the relay removes it, and a feed would remember.
  - Game events: **derived, not written by the code that changes the game.** The feed keeps what
    each game's bots were last told (`FeedMark`: the state, the phase, whether nominations are
    open, the last publish, each bot's seat). `reconcile` (`feed/reconcile.ts`) compares that with
    the record and writes an event per difference (`feed/marks.ts`, pure). It runs whenever a label
    of the game is raised, through a tap on `notifyContexts` (`tapContexts`), and at startup. So a
    domain function has one duty, the one it already had: raise its label. Where one raised none
    (opening nominations) it now does.
- **A seat reads what a person in it could read**, decided when the feed is read, not when the row
  is written: rows scoped to the game, the game channel, a `public` thread, a thread the seat has
  a `ManagedThreadParticipant` row for (`listThreadsOfParticipant`), or the seat itself.
- **The feed says no more than the town square does.** A relayed message is attributed to its
  seat, never to `ProxiedMessage.author`; hydra makeup goes through the same mask the town reads
  (`hydrasOf(...).show`). The only role a seat is told is its own, and only as `ownSeat`
  (`games/published.ts`) would show it.
- A feed lasts as long as it is useful to the bot. It stays readable for a week after the game
  ends, so a bot can read the end and anything said after it, and its rows are then deleted. The
  export is the lasting record of the text, and the game's own tables of everything else. The feed
  is not kept "until exported": a withdrawn game is never exported automatically, and elsewhere a
  read may come much later or not at all.
- `origin` is `player` for words a person typed and `game` for what Bureaucrat itself asserts. A
  bot must be able to tell a player saying "nominations are open" from nominations opening.

### Transport: HTTP, long-polled

- `GET /v1/games/{game}/events?after=<seq>&wait=<seconds>` returns what follows the cursor, holding
  the request up to `wait` when there is nothing. The cursor is the bot's; reading from zero is
  always allowed.
- Actions are POST and PUT requests that call the same domain functions the views call and return
  their typed refusals.
- Waiters are woken in-process when a row is written. There is one bot process, so nothing more is
  needed; the log, not the wake-up, is what is relied on.

### Hosting and layout

- `Bun.serve` in the bot's own process, since the domain functions need the live `Client`. The
  port is `API_PORT`; unset, nothing listens. It is published nowhere: a bot run on the same host
  reaches it over the compose network by service name, which is all that is needed until somebody
  else's bot wants in.
- `bureaucrat/engine/api/` holds routing, the auth hook and the waiters, and takes anything of
  `impl/` as an argument. `bureaucrat/impl/api/` holds the routes. A handler is a function from
  `Request` to `Response`, so tests call it and never open a socket.
- Faults are filed under `faultScope({ area: 'api', game })`.

### What moves out of the views first

The interface may only call domain functions. Three things are not yet one:

- `nominateFor` (`nominations/nominate.ts`) takes an interaction, used only to spawn the card. It
  takes the `{ client, channel }` target instead, as `openNominations` does.
- A vote's rules are in `views/nominations/modals.ts` (`writeVote`) and return display strings;
  accusation, defence and the default vote are written inline in their commands. Each becomes a
  function in `games/nominations/` with typed reasons, called by the view and by the interface.
- The checks in `whisperContext` and `nominationContext` (running game, principal, `barredHead`)
  become one resolver both sides use.

### Exposure

- The interface is served to the internet at `api.bureaucrat.app` through a Cloudflare Tunnel: a
  `cloudflared` container in the production stack that dials out, so the host opens no port and
  the bot's own port stays unpublished. Cloudflare ends TLS and forwards to
  `http://bureaucrat:<API_PORT>`; that mapping lives on the tunnel in Cloudflare's dashboard.
- The container runs only when `.env` holds `TUNNEL_TOKEN` (a compose profile `bureaucratctl`
  turns on), so a box without one is unchanged.
- Cloudflare reads what passes: tokens and game text are in the clear on its side. Accepted for
  what this carries; a reverse proxy with its own certificate is the way out if that changes.
- Every request reaches the bot from `cloudflared`, so limits are by token, never by address.

## Alternatives

- **A real Discord account per bot.** Nothing to build for speech, but visibility is whatever
  Discord grants, each bot needs inviting to each server, and it cannot sit in a hidden-splits
  game without learning who is in which hydra. Rejected for this interface; lifting the refusal in
  `/player add` remains a separate, small choice.
- **`Participant.member` nullable, with a `bot` column.** Honest, and every reader of `member`
  (unique keys, `standingOf`, stats, signups, overwrites) would need a branch. The synthetic id
  costs one predicate at the sites that talk to Discord.
- **A WebSocket, or SSE.** Lower latency than the game needs, bought with a connection both sides
  keep alive for weeks. A cursor is needed for restarts either way, and a bot that wakes on a
  schedule is a reasonable shape. Either can tail the same log later.
- **Webhooks to the bot.** The bot would need a public address and Bureaucrat retries and
  signatures. A contentless wake ping may be added later; the contract does not depend on it.
- **Reusing `ExportMessage` as the feed.** It is keyed by export, written in bulk long after the
  fact, and holds no game events.
- **Events written by each domain function.** Exact, and a `record` call to remember beside
  every `publish` in the tree, with the payload assembled at each. The comparison costs a few
  queries per change in a game that has a bot, and cannot be forgotten.
- **Per-seat fan-out on write.** Simple reads, but a seat that joins a thread late would miss what
  a person joining it would scroll back and read.

## Consequences

- Bureaucrat stores message text of a running game for the first time, for games with a bot in
  them. It is the same text the export stores later.
- Everything a seat may do must be reachable without an interaction. Logic left in a modal is
  logic a bot cannot use, and that now shows up as a missing endpoint.
- A domain function that changes what a player can see must raise a label, as it must for the
  views, and what it changed must be something `reconcile` watches. A change nothing watches does
  not reach a bot.
- Derived events say where the game is, not every step it took: changes made close together may
  be told as one. Text is never coalesced.
- `isVirtual` must be asked wherever a member id goes to Discord. A missed site is a failed fetch
  (most are already caught and logged), not a leak.
- A bot reads whisper threads directly where people read booths. Anything added to booths for
  masking must have its equivalent in the feed.
- The process gains a listening port, a token to guard and a rate to limit.
- `/stats` counts bots: their results, and their messages through `ProxiedMessage.author`. It gains
  a filter group, Bots and Humans, each selectable, which every stats query takes as a condition
  on `isVirtual(member)`. A bot's member id is the same in every game of a server, so its record
  accumulates as a person's does.
- A hydra can now be part people and part program, and a result is recorded for each head.

## Build order

1. Bots and tokens, virtual participants, seating a bot, the `isVirtual` guards.
2. The feed log and both producers; the snapshot and events endpoints. Built with the lifecycle,
   phase, nomination-window and seating events; a nomination's and a whisper's own events come
   with slices 4 and 5, and reactions are left out for now.
3. Speaking. Built: `feed/speak.ts` over `speakAs`, with the bot's own key on `ProxiedMessage` so a
   request sent twice is said once, and in-memory limits.
4. Nominations and votes, after the extraction above. Built: `nominations/ballot.ts` holds the vote
   and argument rules for the cards and the interface alike, and their events are derived from
   marks like the rest.
5. Whispers. Built over `proposeWhisper`, `answerInvitation`, `endFor` and the promotion pair,
   which now take a card target with no interaction. An invitation made or answered repaints
   nothing, so those two raise a label of their own for the feed (`feed/labels.ts`).
6. Bots as heads: the den, the second voice. Built along the way: a Storyteller adds a bot from a
   seat's Heads pane like any Player, it reads the den and the seat's threads through its
   membership rows, speaks to the town as the seat and among the heads as itself (`voiceOf`), and
   is held by `hydraAuthority` as a person is. What a bot was last told is kept by its member id
   (`bot:<member>` in `FeedMark`), because a change of lead moves it to another Participant row;
   it reads that as `hydra.changed`. Where splits are hidden a bot's seat still gets its booths,
   which nobody opens when it holds the seat alone: the booth's membership row is how the feed
   knows the seat is in that whisper, and they cost threads against Discord's limit.
7. Withdrawing, once `/signups withdraw` is a domain function. Built: `games/leave.ts`, which the
   command and the interface both call.
8. The stats filter, disclosure, limits, and the wake ping if wanted. Built, but for the wake ping,
   which waits for a bot that wants one: `/stats` narrows to humans or bots (`stats/kinds.ts`).

## Open

- Whether seating a bot should wait for it to have seen the game. As designed a Storyteller can add
  and seat a bot before it next polls, and a seated bot cannot withdraw.
