import type { Client } from 'discord.js';
import { getOrCreateGameSettings } from '../../../drizzle/game-settings';
import { insertFollow } from '../../../drizzle/follows';
import { listThreadsOfParticipant } from '../../../drizzle/managed-thread-participants';
import { getParticipantByMember, insertParticipant } from '../../../drizzle/participants';
import { getPrincipalByMember } from '../../../drizzle/seat-heads';
import {
  deleteSignup,
  deleteSignupsFollowing,
  getSignup,
  getSignupByMember,
  insertSignup,
} from '../../../drizzle/signups';
import type { Game } from '../../../schema/core/games.sql';
import type { Signup } from '../../../schema/core/people.sql';
import { backpackRefusal, type BackpackRefusal } from './backpack-rule';
import {
  joinByRole,
  joinThreads,
  swapInPublicThreads,
  type JoinOutcome,
  type ManagedThreadRow,
  type ParticipantRow,
} from './membership';
import { displayNames } from '../views/queue/members';
import { logger } from '../../../utilities/logger';
import { S } from '../../../strings';
import { grantGameRole } from './roles';
import { signupModeOf } from './signup-modes';
import { syncMemberOverwrite } from './member-overwrite';

type GameRow = typeof Game.$inferSelect;
export type SignupRow = typeof Signup.$inferSelect;
type Role = SignupRow['role'];

export type RequestResult =
  | { ok: true; signup: SignupRow }
  | { ok: false; reason: 'ended' }
  | { ok: false; reason: 'already-member'; role: Role }
  | { ok: false; reason: 'already-pending' };

export const requestSignup = async (
  game: GameRow,
  member: bigint,
  role: Role,
  message?: string | null,
  follows?: bigint | null,
): Promise<RequestResult> => {
  if (game.state === 'completed') return { ok: false, reason: 'ended' };

  const participant = await getParticipantByMember(game.id, member);
  if (participant) return { ok: false, reason: 'already-member', role: participant.role };

  if (await getSignupByMember(game.id, member)) return { ok: false, reason: 'already-pending' };

  return {
    ok: true,
    signup: await insertSignup({ game: game.id, member, role, message: message ?? null, follows: follows ?? null }),
  };
};

export type SignUpResult =
  | { ok: true; joined: false; signup: SignupRow }
  | { ok: true; joined: true; participant: ParticipantRow; threads: JoinOutcome }
  | Extract<RequestResult, { ok: false }>
  | { ok: false; reason: 'closed' | BackpackRefusal };

/**
 * A member asking to join, by the game's mode for the role: refused while
 * closed, a pending request under applications, and membership at once when
 * open. A Backpacker names whom to read along with (`follows`), a Player of
 * the game or somebody who has asked to be one, and is never open: that
 * Player answers first (`games/backpack.ts`).
 */
export const signUp = async (
  client: Client,
  game: GameRow,
  member: bigint,
  role: Role,
  message?: string | null,
  follows?: bigint | null,
): Promise<SignUpResult> => {
  const mode = signupModeOf(await getOrCreateGameSettings(game.id), role);
  if (mode === 'closed') return { ok: false, reason: 'closed' };

  if (role === 'Backpacker') {
    const host =
      follows == null
        ? undefined
        : ((await getParticipantByMember(game.id, follows)) ?? (await getSignupByMember(game.id, follows)));
    const refused = backpackRefusal(member, follows, host?.role);
    if (refused) return { ok: false, reason: refused };
  }

  const requested = await requestSignup(game, member, role, message, role === 'Backpacker' ? follows : null);
  if (!requested.ok) return requested;
  if (mode !== 'open') return { ok: true, joined: false, signup: requested.signup };

  const accepted = await acceptSignup(client, game, requested.signup.id);
  if (!accepted.ok) return { ok: false, reason: 'already-pending' };
  return { ok: true, joined: true, participant: accepted.participant, threads: accepted.threads };
};

/** Said once in the Player's ST thread, the one place their Backpacker may write. */
const welcomeBackpacker = async (
  client: Client,
  game: GameRow,
  backpacker: ParticipantRow,
  host: ParticipantRow,
  threads: ManagedThreadRow[],
): Promise<void> => {
  const own = threads.find((t) => t.kind === 'ST thread');
  if (!own) return;
  try {
    const thread = await client.channels.fetch(String(own.thread));
    if (!thread?.isSendable()) return;
    const names = await displayNames(client, game.guild, [backpacker.member, host.member]);
    const called = (member: bigint) => names[String(member)] ?? String(member);
    await thread.send({
      content: S.proxies.backpackWelcome(called(backpacker.member), called(host.member)),
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    logger.warn({ message: `Could not welcome backpacker ${backpacker.member} in game ${game.id}.`, error });
  }
};

export type AcceptResult =
  | { ok: true; participant: ParticipantRow; threads: JoinOutcome }
  | { ok: false; reason: 'not-found' | 'already-member' | 'awaiting-host' | 'no-host' };

/**
 * The request becomes membership. A Player is seated later, from Seating. A
 * Backpacker's needs their Player's word first; they then join every thread
 * the Player is in and the public ones, and the Player's ST thread is told
 * the one rule they are on their honour to keep.
 */
export const acceptSignup = async (client: Client, game: GameRow, signupId: string): Promise<AcceptResult> => {
  const signup = await getSignup(signupId);
  if (!signup || signup.game !== game.id) return { ok: false, reason: 'not-found' };

  if (await getParticipantByMember(game.id, signup.member)) {
    await deleteSignup(signup.id);
    return { ok: false, reason: 'already-member' };
  }

  if (signup.role === 'Backpacker') {
    // Whoever was named, it is their seat that is followed: a hydra's record is kept on its lead.
    const host = signup.follows !== null ? await getPrincipalByMember(game.id, signup.follows) : undefined;
    if (!host || host.role !== 'Player') return { ok: false, reason: 'no-host' };
    if (!signup.hostAgreedAt) return { ok: false, reason: 'awaiting-host' };

    const participant = await insertParticipant({ game: game.id, member: signup.member, role: 'Backpacker' });
    await insertFollow({ game: game.id, target: host.id, follower: participant.id });
    await syncMemberOverwrite(client, game, participant.member);
    const theirs = await listThreadsOfParticipant(host.id);
    const privately = await joinThreads(client, participant, theirs);
    // Start's ping has been and gone for somebody arriving mid-game.
    const publicly = await swapInPublicThreads(client, game.id, participant, null);
    await grantGameRole(client, game, participant);
    await deleteSignup(signup.id);
    await welcomeBackpacker(client, game, participant, host, theirs);

    return {
      ok: true,
      participant,
      threads: { joined: privately.joined + publicly.joined, failed: [...privately.failed, ...publicly.failed] },
    };
  }

  const participant = await insertParticipant({ game: game.id, member: signup.member, role: signup.role });
  const threads = await joinByRole(client, participant);
  await grantGameRole(client, game, participant);
  await deleteSignup(signup.id);
  await syncMemberOverwrite(client, game, participant.member);

  return { ok: true, participant, threads };
};

/** A would-be Player turned down takes the requests to backpack them along. */
export const declineSignup = async (signupId: string): Promise<void> => {
  const signup = await getSignup(signupId);
  if (!signup) return;
  await deleteSignup(signup.id);
  if (signup.role === 'Player') await deleteSignupsFollowing(signup.game, signup.member);
};
