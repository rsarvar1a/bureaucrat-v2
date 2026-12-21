import type { Client } from 'discord.js';
import { ApiError, json, type Route } from '../../engine/api/http';
import { createLimiter } from '../../engine/api/limit';
import { setBotAvatar } from '../../drizzle/bots';
import { listOpenGamesOfMember } from '../../drizzle/feed';
import { currentPhase } from '../../drizzle/game-phases';
import { getGame } from '../../drizzle/games';
import { getManagedThread } from '../../drizzle/managed-threads';
import { getParticipant, getParticipantByMember } from '../../drizzle/participants';
import { standingOfParticipant } from '../../drizzle/seat-heads';
import { listSeating } from '../../drizzle/seating';
import { listVotes } from '../../drizzle/votes';
import { getWhisper, listWhisperMembers, type WhisperRow } from '../../drizzle/whispers';
import { emojiOf } from '../discord/games/feed/emoji';
import { feedHead, readFeed } from '../discord/games/feed/read';
import { channelsOf, readerOf, type Reader } from '../discord/games/feed/reader';
import { feedWaiters } from '../discord/games/feed/record';
import { snapshotOf } from '../discord/games/feed/snapshot';
import { speak, type SpeakRefusal } from '../discord/games/feed/speak';
import { barredHead } from '../discord/games/hydra/principal';
import { leaveGame } from '../discord/games/leave';
import { argue, castVote, loadNomination, type Found } from '../discord/games/nominations/ballot';
import { nominate, STORYTELLER, type NominateReason } from '../discord/games/nominations/nominate';
import { publish } from '../discord/games/publish';
import { answerPromotion, askPromotion, endFor } from '../discord/games/whispers/close';
import { proposeWhisper } from '../discord/games/whispers/post';
import { answerInvitation } from '../discord/games/whispers/propose';
import { whisperChanged } from '../discord/views/whispers/events';
import { botOf } from './auth';
import {
  answerBody,
  avatarBody,
  feedQuery,
  isUuid,
  nominationBody,
  promotionBody,
  spokenBody,
  textBody,
  voteBody,
  whisperBody,
} from './params';

export type ApiContext = { client: Client };
type BotRow = Reader['bot'];

const MINUTE = 60_000;
/** Requests a minute for one token, and messages a minute for one seat: the game's webhook is everybody's. */
const requests = createLimiter(120, MINUTE);
const messages = createLimiter(20, MINUTE);

const slowDown = (seconds: number, what: string) =>
  new ApiError(429, 'rate-limited', `Too many ${what}. Try again in ${seconds}s.`, {
    'retry-after': String(seconds),
  });

/** Whose request this is, counted against that bot's rate. */
const enter = async (request: Request): Promise<BotRow> => {
  const bot = await botOf(request);
  const wait = requests.take(bot.id);
  if (wait !== null) throw slowDown(wait, 'requests');
  return bot;
};

/**
 * The bot's place in a game. A game in another server, or one that does not
 * exist, is not told apart from one the bot is simply not in.
 */
const readerIn = async (bot: BotRow, gameId: string): Promise<Reader> => {
  const game = isUuid(gameId) ? await getGame(gameId) : undefined;
  const self = game && game.guild === bot.guild ? await getParticipantByMember(game.id, bot.member) : undefined;
  if (!game || !self) throw new ApiError(403, 'not-in-game', 'This bot is not in that game.');
  return readerOf(bot, game, self);
};

/** What each refusal to speak is as a response: most are the game saying no, two are worth trying again. */
const SPEAK_STATUS: Record<SpeakRefusal, [number, string]> = {
  'not-seated': [409, 'The bot has no seat in this game.'],
  ended: [409, 'The game is over.'],
  'not-readable': [404, 'No such channel among those this seat reads.'],
  'not-writable': [409, 'This seat may read that channel but not speak in it.'],
  silenced: [409, 'This seat is in a synchronous whisper and is silent in the town until it ends.'],
  capped: [409, 'This seat has sent every public message its cap allows this phase.'],
  empty: [400, 'There is nothing to say.'],
  'too-long': [400, 'A message is at most 2000 characters.'],
  'bad-reply': [409, 'The message to reply to is not in that channel.'],
  'key-reused': [409, 'That key was used for a message in another game. A key is used once.'],
  'in-progress': [503, 'A request with that key is still being said. Try again with the same key.'],
  failed: [503, 'Discord could not be reached. Try again with the same key.'],
};

type SeatRow = NonNullable<Reader['standing']['seat']>;

/**
 * The seat a bot acts for, where acting is more than speaking: the game is
 * running, the bot is seated, and its seat is not its lead's alone to act for.
 */
const actingSeat = async (reader: Reader): Promise<SeatRow> => {
  if (reader.game.state !== 'running') throw new ApiError(409, 'not-running', 'The game is not running.');
  const seat = reader.standing.seat;
  if (!seat) throw new ApiError(409, 'not-seated', 'The bot has no seat in this game.');
  if (await barredHead(reader.game.id, reader.bot.member)) {
    throw new ApiError(409, 'not-lead', "Only this seat's lead may act for it in this game.");
  }
  return seat;
};

const NOMINATION_REFUSED: Record<NominateReason, [string, string]> = {
  closed: ['closed', 'Nominations are not open.'],
  notSeated: ['not-seated', 'The bot has no seat in this game.'],
  notLead: ['not-lead', "Only this seat's lead may act for it in this game."],
  notAlive: ['not-alive', 'A dead seat may not nominate.'],
  alreadyNominated: ['already-nominated', 'This seat has nominated today.'],
  alreadyNominee: ['already-nominee', 'That seat has been nominated today.'],
  storytellerOff: ['storyteller-off', 'This game does not let the Storyteller be nominated.'],
  badTarget: ['bad-target', 'No such seat in this game.'],
  noChannel: ['no-channel', 'The game has nowhere to post the nomination.'],
};

const BALLOT_REFUSED = {
  closed: 'That day is over: votes and arguments have closed.',
  locked: 'A hand has been locked: that can no longer be written.',
  spent: 'This seat has no vote left: its ghost vote is spent.',
  notYours: "The accusation is the accuser's to write and the defense the nominee's.",
} as const;

const refuse = (reason: keyof typeof BALLOT_REFUSED): ApiError =>
  new ApiError(409, reason === 'notYours' ? 'not-yours' : reason, BALLOT_REFUSED[reason]);

/** A nomination of the reader's game, by the id in the path. */
const nominationIn = async (reader: Reader, id: string): Promise<Found> => {
  const found = isUuid(id) ? await loadNomination(id) : null;
  if (!found || found.game.id !== reader.game.id) {
    throw new ApiError(404, 'no-such-nomination', 'No such nomination in this game.');
  }
  return found;
};

const argument =
  (which: 'accusation' | 'defense'): Route<ApiContext>['handler'] =>
  async (request, params, { client }) => {
    const reader = await readerIn(await enter(request), params['game']!);
    const seat = await actingSeat(reader);
    const found = await nominationIn(reader, params['nomination']!);
    const refusal = await argue(client, found, seat.id, { [which]: await textBody(request) });
    if (refusal) throw refuse(refusal);
    return json({ nomination: found.nomination.id });
  };

/** What a whisper refusal says, by its code: the codes are the game's own. */
const WHISPER_REFUSED: Record<string, string> = {
  'not-running': 'Whispers open once the game starts, and need somewhere to be announced.',
  'not-player': 'Only a Player may whisper.',
  'invitee-not-player': 'Every seat invited must be held by a Player.',
  self: 'A seat cannot whisper with itself.',
  'no-group': 'This game has no group whispers.',
  'no-async': 'This game has no asynchronous whispers.',
  'no-neighbour': 'This game has no free whispers between neighbours.',
  'not-neighbours': 'A free whisper is with one neighbouring seat.',
  'over-budget': 'Not enough whispers left today.',
  'in-whisper': 'This seat is in a synchronous whisper: end or promote it first.',
  'other-in-whisper': 'Another seat in it is in a synchronous whisper still.',
  duplicate: 'An invitation or a whisper between these seats is under way already.',
  night: 'There are no whispers at night.',
  'not-invited': 'This seat was not invited to that whisper.',
  answered: 'This seat has answered already.',
  closed: 'That is no longer waiting for an answer.',
  'not-open': 'That whisper is not open.',
  'not-member': 'This seat is not in that whisper.',
  'already-ended': "This seat's part in that whisper has ended.",
  async: 'That whisper is asynchronous already.',
  free: 'A free whisper cannot be promoted.',
  promoting: 'A request to promote that whisper is waiting already.',
};

const refuseWhisper = (reason: string): ApiError =>
  new ApiError(409, reason, WHISPER_REFUSED[reason] ?? 'The game refused that.');

/** A whisper of the reader's game that its seat is part of; any other is as good as absent. */
const whisperIn = async (reader: Reader, id: string): Promise<WhisperRow> => {
  const whisper = isUuid(id) ? await getWhisper(id) : undefined;
  const mine =
    whisper?.game === reader.game.id &&
    (await listWhisperMembers(whisper.id)).some((m) => m.participant.id === reader.standing.principal.id);
  if (!whisper || !mine) throw new ApiError(404, 'no-such-whisper', 'No such whisper for this seat.');
  return whisper;
};

const channelOf = async (whisper: WhisperRow): Promise<string | null> => {
  const thread = whisper.thread ? await getManagedThread(whisper.thread) : undefined;
  return thread ? String(thread.thread) : null;
};

export const routes: Route<ApiContext>[] = [
  {
    method: 'GET',
    pattern: '/v1/bot',
    handler: async (request) => {
      const bot = await enter(request);
      return json({ name: bot.name, avatar: bot.avatar });
    },
  },
  {
    method: 'PUT',
    pattern: '/v1/bot/avatar',
    handler: async (request) => {
      const bot = await enter(request);
      const row = await setBotAvatar(bot.id, await avatarBody(request));
      return json({ name: bot.name, avatar: row?.avatar ?? null });
    },
  },
  {
    method: 'GET',
    pattern: '/v1/games',
    handler: async (request) => {
      const bot = await enter(request);
      const rows = (await listOpenGamesOfMember(bot.member)).filter(({ game }) => game.guild === bot.guild);
      const games = await Promise.all(
        rows.map(async ({ game, participant }) => {
          const { seat } = await standingOfParticipant(participant);
          return {
            game: game.id,
            name: game.name,
            state: game.state,
            seat: seat?.id ?? null,
            number: seat?.seat ?? null,
          };
        }),
      );
      return json({ games });
    },
  },
  {
    method: 'GET',
    pattern: '/v1/games/:game',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      return json(await snapshotOf(client, reader, await feedHead(reader)));
    },
  },
  {
    method: 'GET',
    pattern: '/v1/games/:game/emoji',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      const emoji = await emojiOf(client as Client<true>, reader.game.guild);
      return json({ emoji: emoji.map(({ name, animated, url, from }) => ({ name, animated, url, from })) });
    },
  },
  {
    method: 'GET',
    pattern: '/v1/games/:game/events',
    handler: async (request, params) => {
      const bot = await enter(request);
      const reader = await readerIn(bot, params['game']!);
      const { after, wait, limit } = feedQuery(new URL(request.url));

      const seen = feedWaiters.stamp(reader.game.id);
      const page = await readFeed(reader, after, limit);
      if (page.events.length > 0 || wait === 0) return json(page);

      await feedWaiters.hold(reader.game.id, bot.id, wait * 1000, seen, request.signal);
      // Read as whoever the bot is now: what it waited for may have been its own seat changing.
      return json(await readFeed(await readerIn(bot, params['game']!), after, limit));
    },
  },
  {
    method: 'POST',
    pattern: '/v1/games/:game/messages',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      const said = await spokenBody(request);

      const wait = reader.standing.seat ? messages.take(reader.standing.seat.id) : null;
      if (wait !== null) throw slowDown(wait, 'messages');

      const spoke = await speak(client, reader, await channelsOf(reader), said);
      if (!spoke.ok) {
        const [status, message] = SPEAK_STATUS[spoke.reason];
        throw new ApiError(status, spoke.reason, message);
      }
      return json({ message: String(spoke.message), channel: String(spoke.channel) }, 201);
    },
  },
  {
    method: 'POST',
    pattern: '/v1/games/:game/nominations',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      await actingSeat(reader);
      const { target, accusation } = await nominationBody(request);

      const phase = await currentPhase(reader.game.id);
      if (phase?.phase !== 'day') throw new ApiError(409, 'closed', 'Nominations are not open.');
      const result = await nominate(
        client,
        reader.game,
        phase,
        reader.bot.member,
        target ?? STORYTELLER,
        accusation,
        null,
      );
      if (!result.ok) {
        const [code, message] = NOMINATION_REFUSED[result.reason];
        throw new ApiError(409, code, message);
      }
      const { id, kind, plaintiff, defendant, required } = result.nomination;
      return json(
        { nomination: id, kind, plaintiff, defendant, accusation: result.nomination.accusation, required },
        201,
      );
    },
  },
  {
    method: 'PUT',
    pattern: '/v1/games/:game/nominations/:nomination/vote',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      const seat = await actingSeat(reader);
      const found = await nominationIn(reader, params['nomination']!);
      const text = await voteBody(request);

      const line = (await listVotes(found.nomination.id)).find((entry) => entry.seat.id === seat.id);
      if (!line) throw new ApiError(409, 'no-vote', 'This seat has no vote in that nomination.');
      const refusal = await castVote(client, found, line, text);
      if (refusal) throw refuse(refusal);
      return json({ nomination: found.nomination.id, seat: seat.id });
    },
  },
  { method: 'PUT', pattern: '/v1/games/:game/nominations/:nomination/accusation', handler: argument('accusation') },
  { method: 'PUT', pattern: '/v1/games/:game/nominations/:nomination/defense', handler: argument('defense') },
  {
    method: 'POST',
    pattern: '/v1/games/:game/whispers',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      await actingSeat(reader);
      const asked = await whisperBody(request);

      const seating = await listSeating(reader.game.id);
      const invitees = await Promise.all(
        asked.with.map(async (seat) => {
          const player = seating.find((row) => row.seat.id === seat)?.seat.player;
          return player ? getParticipant(player) : undefined;
        }),
      );
      if (invitees.some((invitee) => !invitee)) {
        throw new ApiError(409, 'bad-target', 'Every seat invited must be a held seat of this game.');
      }

      const posted = await proposeWhisper(
        client,
        { client },
        {
          game: reader.game,
          initiator: reader.standing.principal,
          invitees: invitees.filter((invitee) => invitee !== undefined),
          async: asked.async,
          free: asked.free,
        },
      );
      if (!posted.ok) throw refuseWhisper(posted.reason);
      return json(
        posted.kind === 'opened'
          ? { whisper: posted.whisper.id, state: 'opened', channel: await channelOf(posted.whisper) }
          : { whisper: posted.whisper.id, state: 'invited', channel: null },
        201,
      );
    },
  },
  {
    method: 'POST',
    pattern: '/v1/games/:game/whispers/:whisper/answer',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      await actingSeat(reader);
      const whisper = await whisperIn(reader, params['whisper']!);
      const accept = await answerBody(request);

      const result = await answerInvitation(client, reader.game, whisper.id, reader.standing.principal, accept);
      if (!result.ok) throw refuseWhisper(result.reason);
      // The invitation card repaints from its own press; an answer from here has to ask it to.
      await publish(client, [whisperChanged(whisper.id)]);
      return json({
        whisper: whisper.id,
        state: result.outcome,
        channel: result.outcome === 'opened' ? await channelOf(result.whisper) : null,
      });
    },
  },
  {
    method: 'POST',
    pattern: '/v1/games/:game/whispers/:whisper/end',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      await actingSeat(reader);
      const whisper = await whisperIn(reader, params['whisper']!);

      const ended = await endFor(client, reader.game, whisper, reader.standing.principal);
      if (!ended.ok) throw refuseWhisper(ended.reason);
      return json({ whisper: whisper.id, closed: ended.closed });
    },
  },
  {
    method: 'POST',
    pattern: '/v1/games/:game/whispers/:whisper/promotion',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      await actingSeat(reader);
      const whisper = await whisperIn(reader, params['whisper']!);
      const body = await promotionBody(request);
      const me = reader.standing.principal;

      if (body.ask) {
        const asked = await askPromotion(client, { client }, reader.game, whisper, me);
        if (!asked.ok) throw refuseWhisper(asked.reason);
        return json({ whisper: whisper.id, state: 'asked' });
      }
      const answered = await answerPromotion(client, reader.game, whisper.id, me, body.accept);
      if (!answered.ok) throw refuseWhisper(answered.reason);
      return json({ whisper: whisper.id, state: answered.outcome });
    },
  },
  {
    method: 'DELETE',
    pattern: '/v1/games/:game/membership',
    handler: async (request, params, { client }) => {
      const reader = await readerIn(await enter(request), params['game']!);
      const left = await leaveGame(client, reader.game, reader.bot.member);
      if (!left.ok) {
        throw left.reason === 'ended'
          ? new ApiError(409, 'ended', 'The game is over.')
          : new ApiError(409, 'seated', 'A bot that holds a seat, or is a head of one, cannot withdraw.');
      }
      return new Response(null, { status: 204 });
    },
  },
];
