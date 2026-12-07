import { DiscordAPIError, RESTJSONErrorCodes, type Client } from 'discord.js';
import { writable } from '../../../../engine/discord/views/threads';
import { currentPhase } from '../../../../drizzle/game-phases';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getGame } from '../../../../drizzle/games';
import { getManagedThread, listManagedThreads } from '../../../../drizzle/managed-threads';
import { listParticipants } from '../../../../drizzle/participants';
import { listSeating } from '../../../../drizzle/seating';
import { getOpenWhisperOfThread, listOpenWhispers, updateWhisper } from '../../../../drizzle/whispers';
import type { Game } from '../../../../schema/core/games.sql';
import type { ManagedThread } from '../../../../schema/core/threads.sql';
import { S } from '../../../../strings';
import { isTransient } from '../../errors/classify';
import { fault } from '../../errors/record';
import { whisperChanged } from '../../views/whispers/events';
import { applyMemberOverwrite } from '../member-overwrite';
import { closeOpenDays } from '../nominations/open';
import { FIRST } from '../phases';
import { publish } from '../publish';
import { endWhisperRows, reopenNeighbourWhispers, sayIn } from '../whispers/close';
import { boothsOf, lockOnClose } from '../whispers/rules';
import type { Step } from './moving';
import { threadLocked, whisperFate, type PhaseLike } from './plan';

type GameRow = typeof Game.$inferSelect;
type ThreadRow = typeof ManagedThread.$inferSelect;

export type Report = (step: Step, done?: number, total?: number) => void;

const ATTEMPTS = 3;
/** Each thread is its own rate limit bucket, so a few at once is quicker and no harder on Discord. */
const THREADS_AT_ONCE = 4;

/**
 * One change that must not be silently lost: a transient error is tried
 * again, and what still fails is recorded and counted, so the window can say
 * so and offer to finish. False when it did not go through.
 */
const attempt = async (
  operation: string,
  fn: () => Promise<void>,
  extra?: Parameters<typeof fault>[3],
): Promise<boolean> => {
  for (let tries = 1; ; tries++) {
    try {
      await fn();
      return true;
    } catch (error) {
      if (tries < ATTEMPTS && isTransient(error)) {
        await Bun.sleep(1_000 * tries);
        continue;
      }
      fault(operation, 'degraded', error, extra);
      return false;
    }
  }
};

const pooled = async <T>(items: T[], size: number, fn: (item: T) => Promise<void>): Promise<void> => {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await fn(item);
  };
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, worker));
};

const isGone = (error: unknown): boolean =>
  error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownChannel;

/** Locks or unlocks one thread if it is not already as it should be; a deleted thread needs nothing. */
const reconcileLock = async (
  client: Client,
  gameId: string,
  now: PhaseLike,
  row: ThreadRow,
  standing: boolean,
  booths: ThreadRow[],
): Promise<void> => {
  // Read here, not before the pass: a whisper opened, or the game ended, while it ran.
  const [game, open] = await Promise.all([getGame(gameId), getOpenWhisperOfThread(row.id)]);
  const want = threadLocked(game?.state === 'running', now, open !== undefined, standing);

  // A booth is a side of the thread and is locked as it is.
  for (const each of [row, ...boothsOf(booths, row.id)]) {
    const thread = await client.channels.fetch(String(each.thread)).catch((error: unknown) => {
      if (isGone(error)) return null;
      throw error;
    });
    if (!thread?.isThread() || thread.locked === want) continue;

    await writable(thread);
    await thread.setLocked(want, want ? (now.phase === 'night' ? 'Night fell' : 'Whisper ended') : 'Whisper open');
  }
};

/**
 * Brings a game's whispers to where its phase says they should be: closes
 * the ones the phase ends, carries the neighbours' standing ones across a
 * day that followed a day, opens fresh ones for neighbours when a day `began`,
 * then locks and unlocks only the threads that differ and gives back only
 * the town voices that changed. Safe to run again: nothing here depends on
 * what an earlier run managed.
 */
export const settleWhispers = async (
  client: Client,
  game: GameRow,
  options: { began: boolean; report?: Report },
): Promise<{ failed: number }> => {
  const report = options.report ?? (() => undefined);
  const now: PhaseLike = (await currentPhase(game.id)) ?? FIRST;
  let failed = 0;

  const [settings, seated] = await Promise.all([getOrCreateGameSettings(game.id), listSeating(game.id)]);
  const seatOf = (id: string) => seated.find((row) => row.seat.player === id)?.seat.seat;
  const standing = (participants: string[]): boolean =>
    !lockOnClose(settings.neighbourWhispers, participants.map(seatOf), seated.length);

  // The record first, all of it: from here nobody is whispering who should not be.
  report('whispers');
  const closed: string[] = [];
  for (const { whisper, members } of await listOpenWhispers(game.id)) {
    const fate = whisperFate(now, whisper, standing(members.map((m) => m.participant.id)));
    if (fate === 'close') {
      await endWhisperRows(whisper);
      closed.push(whisper.id);
    } else if (fate === 'carry') {
      await updateWhisper(whisper.id, { day: now.on });
      const thread = whisper.thread ? await getManagedThread(whisper.thread) : undefined;
      if (thread) await sayIn(client, thread.thread, S.whispers.neighbourCarried(now.on));
    }
  }

  if (options.began && now.phase === 'day') {
    report('neighbours');
    const ok = await attempt('phase.neighbours', () => reopenNeighbourWhispers(client, game));
    if (!ok) failed += 1;
  }

  const threads = await listManagedThreads(game.id, 'whisper');
  const booths = await listManagedThreads(game.id, 'booth');
  let done = 0;
  report('threads', done, threads.length);
  await pooled(threads, THREADS_AT_ONCE, async (row) => {
    const ok = await attempt(
      'phase.lock',
      () => reconcileLock(client, game.id, now, row, standing((row.tag ?? '').split(',').filter(Boolean)), booths),
      { channel: row.thread },
    );
    if (!ok) failed += 1;
    report('threads', ++done, threads.length);
  });

  // Every player, not only those whose whisper closed just now: a voice an
  // earlier run failed to give back is found here. One that is right costs no request.
  const players = await listParticipants(game.id, 'Player');
  done = 0;
  report('voices', done, players.length);
  for (const player of players) {
    const ok = await attempt('phase.voice', () => applyMemberOverwrite(client, game, player.member));
    if (!ok) failed += 1;
    report('voices', ++done, players.length);
  }

  await publish(client, closed.map(whisperChanged));
  return { failed };
};

/** Everything a game's phase asks of Discord, from the record alone: what startup and a retry run. */
export const settleGame = async (client: Client, game: GameRow, report?: Report): Promise<{ failed: number }> => {
  report?.('nominations');
  await closeOpenDays(client, game.id, (await currentPhase(game.id))?.id);
  return settleWhispers(client, game, { began: false, ...(report ? { report } : {}) });
};
