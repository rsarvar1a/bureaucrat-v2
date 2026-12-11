import type { Client } from 'discord.js';
import { tapContexts } from '../../../../engine/discord/views/notify';
import {
  deleteFeedMark,
  deleteFeedsEndedBefore,
  listFeedMarks,
  listVirtualParticipants,
  upsertFeedMark,
} from '../../../../drizzle/feed';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { currentPhase, getPhase } from '../../../../drizzle/game-phases';
import { getGame, listRunningGames } from '../../../../drizzle/games';
import { getNomination, listNominationsOfPhase } from '../../../../drizzle/nominations';
import { listVotes } from '../../../../drizzle/votes';
import { getWhisper } from '../../../../drizzle/whispers';
import { standingOfParticipant } from '../../../../drizzle/seat-heads';
import { listSeating } from '../../../../drizzle/seating';
import { withLock } from '../../../../utilities/lock';
import { logger } from '../../../../utilities/logger';
import { fault } from '../../errors/record';
import { nominationShown } from './ballots';
import { changes, liveWhispers, marksOf, type BotMark, type Marks, type Watched } from './marks';
import { noteBots, record } from './record';
import { townSeats } from './snapshot';
import { whispersOf } from './whispers';

/** A game's feed outlives it by this long, for a bot to read how it ended. */
const KEPT_AFTER_END = 7 * 24 * 60 * 60_000;
const SWEEP_EVERY = 60 * 60_000;

let discord: Client | null = null;

const watch = async (gameId: string, known: string[]): Promise<Watched | null> => {
  const game = await getGame(gameId);
  if (!game) return null;

  const [bots, phase, settings, seating] = await Promise.all([
    listVirtualParticipants(gameId),
    currentPhase(gameId),
    getOrCreateGameSettings(gameId),
    listSeating(gameId),
  ]);
  const marks: Record<string, BotMark> = {};
  const principals = new Set<string>();
  for (const bot of bots) {
    const standing = await standingOfParticipant(bot);
    principals.add(standing.principal.id);
    const row = standing.seat ? seating.find((r) => r.seat.id === standing.seat!.id) : undefined;
    const others = [row?.member ?? null, ...(row?.heads ?? []).map((head) => head.member)]
      .filter((member): member is bigint => member !== null && member !== bot.member)
      .map(String)
      .sort();
    marks[String(bot.member)] = {
      participant: bot.id,
      seat: standing.seat?.id ?? null,
      number: standing.seat?.seat ?? null,
      lead: standing.seat !== null && !standing.isHead,
      heads: others,
    };
  }

  const ballots =
    phase?.phase === 'day'
      ? await Promise.all(
          (await listNominationsOfPhase(phase.id)).map(async (nomination) =>
            nominationShown(nomination, await listVotes(nomination.id)),
          ),
        )
      : [];

  return {
    state: game.state,
    phase: phase ? { kind: phase.phase, on: phase.on } : null,
    nominations:
      phase?.phase === 'day'
        ? {
            on: phase.on,
            status:
              phase.nominationsOpenedAt === null ? 'none' : phase.nominationsClosedAt === null ? 'open' : 'closed',
          }
        : null,
    published: settings.publishedAt?.getTime() ?? null,
    ballots,
    whispers: await whispersOf(
      gameId,
      principals,
      known,
      (participant) => seating.find((row) => row.seat.player === participant)?.seat.id ?? null,
    ),
    bots: marks,
  };
};

/**
 * Brings a game's feed up to date with the record: compares what its bots
 * were last told (`FeedMark`) with how the game stands, and writes an event
 * for each difference. Run whenever a label of the game is raised, so the
 * code that changes a game never has to say so twice; running it again finds
 * nothing. A game with no bot left forgets its marks, and one that gains a
 * bot later starts from how it stands then.
 */
export const reconcile = (gameId: string): Promise<void> =>
  withLock(`feed-marks:${gameId}`, async () => {
    // Nearly every game has no bot and no marks: two queries, and done.
    const [bots, stored] = await Promise.all([listVirtualParticipants(gameId), listFeedMarks(gameId)]);
    noteBots(gameId, bots.length > 0);
    if (bots.length === 0 && stored.length === 0) return;

    const before: Marks = Object.fromEntries(stored.map((mark) => [mark.key, mark.value]));
    const watched = bots.length > 0 ? await watch(gameId, liveWhispers(before)) : null;
    const any = watched !== null && Object.keys(watched.bots).length > 0;

    const { events, set, unset } = changes(before, any ? marksOf(watched) : {});

    for (const event of events) {
      if (event.kind !== 'seating.published' || !discord) continue;
      const game = await getGame(gameId);
      const settings = await getOrCreateGameSettings(gameId);
      if (game) event.payload = { seats: await townSeats(discord, game.guild, settings, null) };
    }
    await record(
      gameId,
      events.map((event) => ({
        kind: event.kind,
        origin: 'game' as const,
        audience: event.audience ?? null,
        payload: event.payload,
      })),
    );
    for (const [key, value] of set) await upsertFeedMark(gameId, key, value);
    for (const key of unset) await deleteFeedMark(gameId, key);
  });

const GAME_LABEL = /^game::([0-9a-f-]{36})::/;
const DAY_LABEL = /^nominations::([0-9a-f-]{36})::/;
const NOMINATION_LABEL = /^nomination::([0-9a-f-]{36})::/;
const WHISPER_LABEL = /^whisper::([0-9a-f-]{36})::/;

const gamesOf = async (labels: string[]): Promise<string[]> => {
  const games = new Set<string>();
  for (const label of labels) {
    const game = GAME_LABEL.exec(label)?.[1];
    if (game) games.add(game);
    const day = DAY_LABEL.exec(label)?.[1];
    const phase = day ? await getPhase(day) : undefined;
    if (phase) games.add(phase.game);
    const one = NOMINATION_LABEL.exec(label)?.[1];
    const nomination = one ? await getNomination(one) : undefined;
    if (nomination) games.add(nomination.game);
    const other = WHISPER_LABEL.exec(label)?.[1];
    const whisper = other ? await getWhisper(other) : undefined;
    if (whisper) games.add(whisper.game);
  }
  return [...games];
};

const noticed = (labels: string[]): void => {
  void (async () => {
    for (const game of await gamesOf(labels)) {
      await reconcile(game).catch((error: unknown) =>
        fault('feed.reconcile', 'degraded', error, { area: 'feed', game }),
      );
    }
  })().catch((error: unknown) => fault('feed.reconcile', 'degraded', error, { area: 'feed' }));
};

/**
 * Starts the feed: it follows every label raised about a game, catches up on
 * whatever changed while the bot was down, and drops the feeds of games long
 * over.
 */
export const startFeed = (client: Client): void => {
  discord = client;
  tapContexts(noticed);

  void (async () => {
    for (const game of await listRunningGames()) await reconcile(game.id);
  })().catch((error: unknown) => logger.warn({ message: 'Could not bring the bot feeds up to date.', error }));

  const sweep = () =>
    deleteFeedsEndedBefore(new Date(Date.now() - KEPT_AFTER_END))
      .then((gone) => {
        if (gone > 0) logger.info({ message: `Dropped ${gone} feed row(s) of games long over.` });
      })
      .catch((error: unknown) => fault('feed.sweep', 'ignored', error, { area: 'feed' }));
  void sweep();
  setInterval(() => void sweep(), SWEEP_EVERY).unref();
};
