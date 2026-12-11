import type { Client } from 'discord.js';
import { getPhase } from '../../../../drizzle/game-phases';
import { getGame } from '../../../../drizzle/games';
import { getNomination, updateNomination, type NominationRow } from '../../../../drizzle/nominations';
import { listVotes, setVoteText, type BallotEntry } from '../../../../drizzle/votes';
import type { Game, GamePhase } from '../../../../schema/core/games.sql';
import { nominationChanged } from '../../views/nominations/events';
import { votingLive } from './open';
import { publish } from './publish';
import { mayVote } from './rules';

export type Found = {
  nomination: NominationRow;
  game: typeof Game.$inferSelect;
  phase: typeof GamePhase.$inferSelect;
};

/** The nomination with its game and day, or nothing when any of them is gone. */
export const loadNomination = async (nominationId: string | null | undefined): Promise<Found | null> => {
  const nomination = nominationId ? await getNomination(nominationId) : undefined;
  const [game, phase] = nomination
    ? await Promise.all([getGame(nomination.game), getPhase(nomination.phase)])
    : [undefined, undefined];
  return nomination && game && phase ? { nomination, game, phase } : null;
};

export type VoteRefusal = 'closed' | 'locked' | 'spent';

const kept = (text: string | null): string | null => text?.trim() || null;

/**
 * Writes a ballot line, whoever is holding the pen: the rules are the
 * seat's, not the writer's. A text left out stays as it was.
 */
export const castVote = async (
  client: Client,
  found: Found,
  line: BallotEntry,
  text: { public?: string | null; private?: string | null },
): Promise<VoteRefusal | null> => {
  if (!(await votingLive(found.game, found.phase))) return 'closed';
  if (line.vote.locked) return 'locked';
  if (!mayVote(found.nomination.kind, line.vote.state)) return 'spent';

  const row = await setVoteText(line.vote.id, {
    ...(text.public === undefined ? {} : { public: kept(text.public) }),
    ...(text.private === undefined ? {} : { private: kept(text.private) }),
  });
  if (!row) return 'locked';
  await publish(client, [nominationChanged(found.nomination.id)]);
  return null;
};

export type ArgueRefusal = 'closed' | 'notYours' | 'locked';

/**
 * A seat's own words on a nomination: the accusation is the accuser's until
 * a hand is locked, the defense the nominee's throughout. Writes what it
 * may and answers with the first thing it could not.
 */
export const argue = async (
  client: Client,
  found: Found,
  seatId: string,
  texts: { accusation?: string | undefined; defense?: string | undefined },
): Promise<ArgueRefusal | null> => {
  if (!(await votingLive(found.game, found.phase))) return 'closed';

  const { nomination } = found;
  const patch: { accusation?: string | null; defense?: string | null } = {};
  let refusal: ArgueRefusal | null = null;
  if (texts.accusation !== undefined) {
    if (seatId !== nomination.plaintiff) refusal = 'notYours';
    else if ((await listVotes(nomination.id)).some((v) => v.vote.locked)) refusal = 'locked';
    else patch.accusation = kept(texts.accusation);
  }
  if (texts.defense !== undefined) {
    if (seatId !== nomination.defendant) refusal ??= 'notYours';
    else patch.defense = kept(texts.defense);
  }

  if (Object.keys(patch).length > 0) {
    await updateNomination(nomination.id, patch);
    await publish(client, [nominationChanged(nomination.id)]);
  }
  return refusal;
};
