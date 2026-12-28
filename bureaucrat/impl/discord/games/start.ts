import { ChannelType, ThreadAutoArchiveDuration, type Client, type TextChannel, type ThreadChannel } from 'discord.js';
import { updateGame } from '../../../drizzle/games';
import { syncPlayerOverwrites } from './member-overwrite';
import { syncPlayersOverwrite } from './roles';
import { getOrCreateGameSettings } from '../../../drizzle/game-settings';
import { insertManagedThread, listManagedThreads } from '../../../drizzle/managed-threads';
import { listSeating } from '../../../drizzle/seating';
import { logger } from '../../../utilities/logger';
import type { Game } from '../../../schema/core/games.sql';
import { missingVoicePermissions } from './hydra/relay';
import { ensureDenCards } from './hydra/speak';
import { ensureTown } from './hydra/town';
import { ensureStThreads } from './st-threads';
import { roleMentions, trackedRoles } from './roles';

type GameRow = typeof Game.$inferSelect;

export type StartReport = { publicThreads: number; playerThreads: number; failed: string[] };

export type StartResult = { ok: true; report: StartReport } | { ok: false; reason: 'not-signups' | 'nothing-seated' };

/**
 * The planned threads not yet made, in reverse plan order: Discord lists
 * threads newest first, so making them last-to-first shows the plan's order
 * in the channel, which is the alphabetical one almost every Storyteller writes.
 */
export const threadsToCreate = (planned: string[], existingTags: string[]): string[] => {
  const have = new Set(existingTags);
  return [...new Set(planned)].filter((name) => !have.has(name)).reverse();
};

/** A planned thread moved one place up (`-1`) or down the plan; the plan as it was when there is nowhere to go. */
export const movePlanned = (planned: string[], index: number, by: -1 | 1): string[] => {
  const to = index + by;
  if (index < 0 || index >= planned.length || to < 0 || to >= planned.length) return planned;
  const moved = [...planned];
  [moved[index], moved[to]] = [moved[to]!, moved[index]!];
  return moved;
};

/**
 * Signups are over: the public threads the Storytellers planned open in the
 * game channel, every seated player gets a private thread with the
 * Storytellers, and the game is running. Threads are made in the reverse of
 * how they should read, since Discord lists the newest first: the town's own
 * threads (where a game has them), the public ones, the ST threads, and last
 * the dens, which so sit at the top with the ST threads beneath them and the
 * Storytellers' own threads, from when the game was made, at the bottom. Sequential and forgiving - one
 * refused thread is reported, not fatal - and resumable: the tags say which
 * rows exist, Discord says which threads do, and a second Start finishes the job.
 */
export const startGame = async (client: Client, game: GameRow): Promise<StartResult> => {
  if (game.state !== 'signups') return { ok: false, reason: 'not-signups' };

  const seated = await listSeating(game.id);
  if (seated.length === 0) return { ok: false, reason: 'nothing-seated' };

  const channel = (await client.channels.fetch(String(game.channel)).catch(() => null)) as TextChannel | null;
  if (!channel || !('threads' in channel))
    return { ok: true, report: { publicThreads: 0, playerThreads: 0, failed: ['channel'] } };

  const report: StartReport = { publicThreads: 0, playerThreads: 0, failed: [] };
  const existing = await listManagedThreads(game.id);
  const settings = await getOrCreateGameSettings(game.id);

  // A Start cut short (a restart, a rate limit) may have made a thread and
  // died before its row: a thread of the right name and type that no row
  // names is adopted rather than made again.
  const known = new Set(existing.map((t) => String(t.thread)));
  const active = await channel.threads.fetchActive().catch(() => null);
  const orphan = (name: string, type: ChannelType): ThreadChannel | null => {
    const found = active?.threads.find((t) => t.name === name && t.type === type && !known.has(t.id)) ?? null;
    if (found) known.add(found.id);
    return found;
  };

  // The town's threads first, where the town talks in threads (`hydra/town.ts`): they read below everything else.
  await ensureTown(client, { ...game, state: 'running' });

  // A role mentioned in a thread brings its members in, so one ping seats the
  // whole town, Kibitzers included, in each public thread without a member call apiece.
  const welcome = roleMentions(['Player', 'Storyteller', 'Kibitzer', 'Backpacker'], await trackedRoles(game.id));

  for (const name of threadsToCreate(
    settings.plannedThreads,
    existing.map((t) => t.tag ?? ''),
  )) {
    try {
      const adopted = orphan(name, ChannelType.PublicThread);
      const thread =
        adopted ??
        (await channel.threads.create({
          name,
          type: ChannelType.PublicThread,
          autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
          reason: `Game: ${game.name}`,
        }));
      await insertManagedThread({ game: game.id, kind: 'public', tag: name, thread: BigInt(thread.id) });
      report.publicThreads += 1;
      if (adopted) continue;
      await thread
        .send({ content: `${welcome.text.join(' ')} welcome!`, allowedMentions: { roles: welcome.ids } })
        .catch((error: unknown) => logger.warn({ message: `Could not welcome the town to "${name}".`, error }));
    } catch (error) {
      logger.warn({ message: `Could not create public thread "${name}" for game ${game.id}.`, error });
      report.failed.push(name);
    }
  }

  // Every seat's private thread with the Storytellers; an empty seat's opens with them alone.
  const threads = await ensureStThreads(client, game, { rejoin: true, orphan });
  report.playerThreads += threads.created;
  report.failed.push(...threads.failed);

  await updateGame(game.id, { state: 'running' });

  // A game whose hydras speak as one: each gets its Speak card, and the bot must be able to speak.
  if ((await getOrCreateGameSettings(game.id)).hydraVoice === 'conjoined') {
    const missing = await missingVoicePermissions(client, game);
    if (missing.length > 0) report.failed.push(`the hydras' voice (${missing.join(', ')})`);
    // Dens last, so they read above the ST threads.
    await ensureDenCards(client, { ...game, state: 'running' });
    // Heads that speak from their den may not type in town from here on.
    await syncPlayerOverwrites(client, game);
  }
  // Where splits are hidden the whole Players role is shut out of the channel, and of opening threads in it.
  await syncPlayersOverwrite(client, game);

  return { ok: true, report };
};
