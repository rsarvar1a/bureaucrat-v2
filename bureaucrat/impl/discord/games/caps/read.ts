import { currentPhase } from '../../../../drizzle/game-phases';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getSeatPosts, listSeatPosts } from '../../../../drizzle/seat-posts';
import { capOf, counting } from './rules';

/** Where the caps stand in a game now: null while it does not count (caps off, or no phase yet). */
export const capsNow = async (gameId: string) => {
  const settings = await getOrCreateGameSettings(gameId);
  if (!counting(settings)) return null;
  const phase = await currentPhase(gameId);
  if (!phase) return null;
  return {
    settings,
    phase,
    mode: settings.postCapMode === 'hard' ? ('hard' as const) : ('soft' as const),
    cap: capOf(settings),
  };
};

/** One seat's count in a phase; nothing said is zero. */
export const postsOfSeat = async (seatId: string, phaseId: string): Promise<number> =>
  (await getSeatPosts(seatId, phaseId))?.count ?? 0;

/** Every seat's count in a phase, by seat. */
export const postsBySeat = async (phaseId: string): Promise<Map<string, number>> =>
  new Map((await listSeatPosts(phaseId)).map((row) => [row.seat, row.count]));
