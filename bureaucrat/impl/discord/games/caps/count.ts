import { ChannelType, type Client } from 'discord.js';
import { currentPhase } from '../../../../drizzle/game-phases';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getManagedThreadBySnowflake } from '../../../../drizzle/managed-threads';
import { countPost, uncountPost } from '../../../../drizzle/seat-posts';
import type { Game } from '../../../../schema/core/games.sql';
import { capOf, countedPlace, counting, limitOf, UNCOUNTED, type CapSettings, type Claim, type Place } from './rules';

type GameRow = typeof Game.$inferSelect;

/** The place a channel of the game is, for `countedPlace`, where no message is at hand to say. */
export const placeIn = async (client: Client, game: Pick<GameRow, 'channel'>, channelId: bigint): Promise<Place> => {
  if (channelId === game.channel) return { kind: null, type: 'channel' };
  const row = await getManagedThreadBySnowflake(channelId);
  if (row) return { kind: row.kind, type: 'public-thread' };
  const channel = await client.channels.fetch(String(channelId)).catch(() => null);
  // A thread that cannot be read is taken for private: better a message uncounted than one removed in error.
  if (!channel?.isThread() || channel.type === ChannelType.PrivateThread) return { kind: null, type: 'private-thread' };
  return { kind: null, type: 'public-thread' };
};

/**
 * Counts one public message for a seat, in the game's current phase. Every
 * way a seat speaks comes through here: what a member types (`typed.ts`) and
 * what the bot says for a seat (`speakAs`, which is hydras, booths, `/say` and
 * bot seats alike). Under a hard cap the count and the refusal are one
 * statement, so a claim that is `allowed` holds its place; `releasePost` gives
 * it back if the message is then not said.
 *
 * `place` is asked only once the game is known to count, so a game without
 * caps pays one settings read and nothing else.
 */
export const claimPost = async (
  game: Pick<GameRow, 'id' | 'state'>,
  seatId: string,
  place: () => Place | Promise<Place>,
  given?: CapSettings,
): Promise<Claim> => {
  if (game.state !== 'running') return UNCOUNTED;
  const settings = given ?? (await getOrCreateGameSettings(game.id));
  if (!counting(settings) || !countedPlace(await place())) return UNCOUNTED;
  const phase = await currentPhase(game.id);
  if (!phase) return UNCOUNTED;

  const cap = capOf(settings);
  const limit = limitOf(settings);
  const row = await countPost({ game: game.id, seat: seatId, phase: phase.id }, limit);
  if (!row) return { counted: true, allowed: false, seat: seatId, phase: phase.id, cap: limit ?? 0 };
  return {
    counted: true,
    allowed: true,
    seat: seatId,
    phase: phase.id,
    mode: settings.postCapMode === 'hard' ? 'hard' : 'soft',
    cap,
    count: row.count,
    quietUntil: row.quietUntil,
  };
};

/** The message a place was claimed for was never said. */
export const releasePost = async (claim: Claim): Promise<void> => {
  if (claim.counted && claim.allowed) await uncountPost(claim.seat, claim.phase);
};
