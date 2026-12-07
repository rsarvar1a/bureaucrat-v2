import { getOrCreateGameSettings } from '../../../../../drizzle/game-settings';
import { getParticipantByMember } from '../../../../../drizzle/participants';
import { showFor } from '../../../games/hydra/rules';
import type { SquareRow } from '../../../games/published';

export type Show = 'names' | 'mask';

/** How hydras are written where the town reads: by name alone when the game hides its splits. */
export const townShow = async (gameId: string): Promise<Show> =>
  showFor((await getOrCreateGameSettings(gameId)).hydraSplits, false);

/** How they are written for one reader: the Storytellers and Kibitzers are always told who the heads are. */
export const showTo = async (gameId: string, member: bigint): Promise<Show> => {
  const settings = await getOrCreateGameSettings(gameId);
  if (settings.hydraSplits !== 'hidden') return 'names';
  const role = (await getParticipantByMember(gameId, member))?.role;
  return showFor('hidden', role === 'Storyteller' || role === 'Kibitzer');
};

/**
 * Marks the held seats among some rows (each is a hydra, if only of one, behind the mask) as not to be told apart, for whatever
 * draws them (`who`, `seatName`, `seatMembers`). The rows are otherwise as
 * they were: a masked seat still has its lead, for the code that acts on it.
 */
export const masker =
  (show: Show) =>
  <T extends SquareRow | null | undefined>(row: T): T =>
    show === 'mask' && row && row.member !== null ? { ...row, masked: true } : row;
