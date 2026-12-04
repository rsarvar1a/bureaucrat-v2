import type { Client } from 'discord.js';
import { getOrCreateGameSettings } from '../../../drizzle/game-settings';
import { getParticipantByMember, insertParticipant } from '../../../drizzle/participants';
import { deleteSignup, getSignup, getSignupByMember, insertSignup } from '../../../drizzle/signups';
import type { Game } from '../../../schema/core/games.sql';
import type { Signup } from '../../../schema/core/people.sql';
import { joinByRole, type JoinOutcome, type ParticipantRow } from './membership';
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
): Promise<RequestResult> => {
  if (game.state === 'completed') return { ok: false, reason: 'ended' };

  const participant = await getParticipantByMember(game.id, member);
  if (participant) return { ok: false, reason: 'already-member', role: participant.role };

  if (await getSignupByMember(game.id, member)) return { ok: false, reason: 'already-pending' };

  return { ok: true, signup: await insertSignup({ game: game.id, member, role, message: message ?? null }) };
};

export type SignUpResult =
  | { ok: true; joined: false; signup: SignupRow }
  | { ok: true; joined: true; participant: ParticipantRow; threads: JoinOutcome }
  | Extract<RequestResult, { ok: false }>
  | { ok: false; reason: 'closed' };

/**
 * A member asking to join, by the game's mode for the role: refused while
 * closed, a pending request under applications, and membership at once when open.
 */
export const signUp = async (
  client: Client,
  game: GameRow,
  member: bigint,
  role: Role,
  message?: string | null,
): Promise<SignUpResult> => {
  const mode = signupModeOf(await getOrCreateGameSettings(game.id), role);
  if (mode === 'closed') return { ok: false, reason: 'closed' };

  const requested = await requestSignup(game, member, role, message);
  if (!requested.ok) return requested;
  if (mode !== 'open') return { ok: true, joined: false, signup: requested.signup };

  const accepted = await acceptSignup(client, game, requested.signup.id);
  if (!accepted.ok) return { ok: false, reason: 'already-pending' };
  return { ok: true, joined: true, participant: accepted.participant, threads: accepted.threads };
};

export type AcceptResult =
  | { ok: true; participant: ParticipantRow; threads: JoinOutcome }
  | { ok: false; reason: 'not-found' | 'already-member' };

/** The request becomes membership. A Player is seated later, from Seating. */
export const acceptSignup = async (client: Client, game: GameRow, signupId: string): Promise<AcceptResult> => {
  const signup = await getSignup(signupId);
  if (!signup || signup.game !== game.id) return { ok: false, reason: 'not-found' };

  if (await getParticipantByMember(game.id, signup.member)) {
    await deleteSignup(signup.id);
    return { ok: false, reason: 'already-member' };
  }

  const participant = await insertParticipant({ game: game.id, member: signup.member, role: signup.role });
  const threads = await joinByRole(client, participant);
  await grantGameRole(client, game, participant);
  await deleteSignup(signup.id);
  await syncMemberOverwrite(client, game, participant.member);

  return { ok: true, participant, threads };
};

export const declineSignup = async (signupId: string): Promise<void> => deleteSignup(signupId);
