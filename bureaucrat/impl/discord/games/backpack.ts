import type { Client, TextBasedChannel } from 'discord.js';
import { writable } from '../../../engine/discord/views/threads';
import { deleteFollowOf, getFollowOf } from '../../../drizzle/follows';
import { listThreadsOfParticipant } from '../../../drizzle/managed-thread-participants';
import { getParticipant, updateParticipantRole } from '../../../drizzle/participants';
import { getPrincipalByMember } from '../../../drizzle/seat-heads';
import type { Game } from '../../../schema/core/games.sql';
import { logger } from '../../../utilities/logger';
import { spawnByRoute } from './create';
import { joinByRole, leaveAllThreads, type JoinOutcome, type ParticipantRow } from './membership';
import { syncMemberOverwrite } from './member-overwrite';
import { grantGameRole, revokeGameRole } from './roles';
import { signUp, type SignUpResult, type SignupRow } from './signups';

type GameRow = typeof Game.$inferSelect;

export const CONSENT_CARD = 'gbackpack';

/**
 * Where the Player is asked: their own thread with the Storytellers once the
 * game has given them one, so the town does not watch; the game channel
 * before that, where there is nowhere private the two of them share.
 */
const consentChannel = async (client: Client, game: GameRow, host: bigint): Promise<TextBasedChannel | null> => {
  const seat = await getPrincipalByMember(game.id, host);
  const own = seat ? (await listThreadsOfParticipant(seat.id)).find((t) => t.kind === 'ST thread') : undefined;
  const channel = await client.channels.fetch(String(own?.thread ?? game.channel)).catch(() => null);
  if (!channel?.isTextBased()) return null;
  await writable(channel);
  return channel;
};

/** Posts the card a Player answers a backpack request on; false when it could not be posted. */
export const askHost = async (client: Client, game: GameRow, signup: SignupRow): Promise<boolean> => {
  try {
    const channel = signup.follows !== null ? await consentChannel(client, game, signup.follows) : null;
    if (!channel) return false;
    await spawnByRoute(
      CONSENT_CARD,
      { client, channel },
      { entityId: game.id, ids: { gconfig: game.id }, visibility: 'public', state: { signup: signup.id } },
    );
    return true;
  } catch (error) {
    logger.warn({ message: `Could not ask the Player about backpack request ${signup.id}.`, error });
    return false;
  }
};

export type BackpackRequest = SignUpResult | { ok: true; joined: false; signup: SignupRow; asked: boolean };

/**
 * A member asks to read along with one Player, or with somebody who has
 * asked to play. The request is a pending signup; the Player is asked at
 * once, and only with their yes, and once they are in the game, can a
 * Storyteller accept it (`acceptSignup`).
 */
export const requestBackpack = async (
  client: Client,
  game: GameRow,
  member: bigint,
  host: bigint | null,
  message?: string | null,
): Promise<BackpackRequest> => {
  const result = await signUp(client, game, member, 'Backpacker', message, host);
  if (!result.ok || result.joined) return result;
  return { ...result, asked: await askHost(client, game, result.signup) };
};

export type PromoteResult =
  | { ok: true; participant: ParticipantRow; threads: JoinOutcome }
  | { ok: false; reason: 'not-backpacker' };

/**
 * A Backpacker's view widens to the whole game. One way only: a Kibitzer has
 * read everything and cannot be narrowed again. They leave the Player's
 * threads as a member, since the Kibitzers' role shows them every thread.
 */
export const promoteBackpacker = async (
  client: Client,
  game: GameRow,
  participantId: string,
): Promise<PromoteResult> => {
  const backpacker = await getParticipant(participantId);
  if (!backpacker || backpacker.game !== game.id || backpacker.role !== 'Backpacker') {
    return { ok: false, reason: 'not-backpacker' };
  }

  await deleteFollowOf(backpacker.id);
  await leaveAllThreads(client, backpacker);
  await revokeGameRole(client, game, backpacker);

  const kibitzer = (await updateParticipantRole(backpacker.id, 'Kibitzer')) ?? { ...backpacker, role: 'Kibitzer' };
  await grantGameRole(client, game, kibitzer);
  const threads = await joinByRole(client, kibitzer);
  await syncMemberOverwrite(client, game, kibitzer.member);

  return { ok: true, participant: kibitzer, threads };
};

/** The Player a Backpacker reads along with; none once that Player has left the game. */
export const hostOf = async (backpackerId: string): Promise<ParticipantRow | null> => {
  const follow = await getFollowOf(backpackerId);
  return follow ? ((await getParticipant(follow.target)) ?? null) : null;
};
