import type { Client } from 'discord.js';
import { currentPhase, listPhases, setPhases } from '../../../../drizzle/game-phases';
import { listRunningGames } from '../../../../drizzle/games';
import type { Game } from '../../../../schema/core/games.sql';
import { logger } from '../../../../utilities/logger';
import { fault, faultScope } from '../../errors/record';
import { gameEvents } from '../../views/games/events';
import { closeOpenDays, repaintDay, teardownPhases } from '../nominations/open';
import { FIRST, key, sequence, type PhaseRef } from '../phases';
import { publish, repaint } from '../publish';
import { advance, claimMove, releaseMove } from './moving';
import { dayBegan } from './plan';
import { settleGame, settleWhispers, type Report } from './settle';

type GameRow = typeof Game.$inferSelect;

const PHASES_WINDOW = 'gphases';
/** The window is not redrawn for progress more often than this. */
const PROGRESS_EVERY = 4_000;

/**
 * Moves the game to `target`. The record and the nominations go first, since
 * they are quick and decide who may vote and whisper; the whispers' threads
 * and town voices, which is where Discord makes a move wait, come last.
 */
const movePhase = async (client: Client, game: GameRow, target: PhaseRef, report: Report) => {
  const before = await currentPhase(game.id);
  const wanted = sequence(target);
  const keep = new Set(wanted.map(key));

  // A backward move deletes the phases beyond the target, and their
  // nominations with them: their cards come down and spent ghost votes return first.
  report('rows');
  const doomed = (await listPhases(game.id)).filter((row) => !keep.has(key(row))).map((row) => row.id);
  await teardownPhases(client, game.id, doomed);
  await setPhases(game.id, wanted);

  const after = await currentPhase(game.id);
  const moved = before?.id !== after?.id;

  // Leaving a day closes its nominations; standing still leaves them be.
  report('nominations');
  await closeOpenDays(client, game.id, after?.id);

  // Votes follow the current day, so the day left and the day returned to both
  // repaint. Leaving one still open already did, through its close.
  if (after && moved) {
    if (before?.nominationsClosedAt) await repaintDay(client, before.id);
    if (after.phase === 'day' && after.nominationsOpenedAt) await repaintDay(client, after.id);
  }

  return settleWhispers(client, game, { began: moved && dayBegan(before, after ?? FIRST), report });
};

/**
 * Runs claimed work in the background and releases the claim when it is
 * over, however it ends. The Phases window shows the claim meanwhile,
 * redrawn as the work reports; at the end the whole game repaints. Nothing
 * here leans on an interaction, so a move Discord holds past the fifteen
 * minutes a token lasts still ends with the window back.
 */
const run = (client: Client, game: GameRow, work: (report: Report) => Promise<{ failed: number }>): Promise<void> =>
  faultScope({ area: 'phases', game: game.id, guild: game.guild }, async () => {
    let painting: Promise<void> | null = null;
    let painted = Date.now();

    const report: Report = (step, done, total) => {
      advance(game.id, step, done, total);
      if (painting || Date.now() - painted < PROGRESS_EVERY) return;
      painting = repaint(client, PHASES_WINDOW, game.id)
        .catch((error: unknown) => {
          logger.debug({ message: 'Could not redraw a phase change in progress.', error });
        })
        .finally(() => {
          painting = null;
          painted = Date.now();
        });
    };

    let failed = 1;
    try {
      failed = (await work(report)).failed;
    } catch (error) {
      fault('phase.move', 'failed', error);
      logger.error({ message: `The phase change of game ${game.id} stopped part-way.`, error });
    } finally {
      // A progress redraw still on its way would land after the last one and leave the window spinning.
      await painting;
      releaseMove(game.id, failed);
      await publish(client, [gameEvents(game.id).Changed]).catch((error: unknown) =>
        logger.warn({ message: `Could not repaint game ${game.id} after its phase change.`, error }),
      );
    }
  });

/** The claim a press must hold before it shows the window as busy; null when another has it. */
export const claimPhaseMove = (game: GameRow, target: PhaseRef) => claimMove(game.id, target);

/** Starts a claimed move; returns at once. */
export const startPhaseMove = (client: Client, game: GameRow, target: PhaseRef): void => {
  void run(client, game, (report) => movePhase(client, game, target, report));
};

/** Starts a claimed settle of the phase the game is already in: the window's "finish" after a move fell short. */
export const startSettle = (client: Client, game: GameRow): void => {
  void run(client, game, (report) => settleGame(client, game, report));
};

/**
 * At startup: a move the last process was in the middle of is finished from
 * the record, one game at a time, and a window left showing it comes back.
 */
export const settleRunningGames = async (client: Client): Promise<void> => {
  for (const game of await listRunningGames()) {
    if (game.state !== 'running') continue;
    const now = (await currentPhase(game.id)) ?? FIRST;
    if (!claimMove(game.id, now)) continue;
    await run(client, game, (report) => settleGame(client, game, report));
  }
};
