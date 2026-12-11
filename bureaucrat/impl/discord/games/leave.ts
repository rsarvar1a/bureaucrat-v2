import type { Client } from 'discord.js';
import { getParticipantByMember } from '../../../drizzle/participants';
import { getSeatHead } from '../../../drizzle/seat-heads';
import { getSeatOfParticipant } from '../../../drizzle/seating';
import { getSignupByMember } from '../../../drizzle/signups';
import type { Game } from '../../../schema/core/games.sql';
import type { Participant } from '../../../schema/core/people.sql';
import { gameEvents } from '../views/games/events';
import { removeMember } from './members';
import { publish } from './publish';
import { declineSignup } from './signups';

type Role = (typeof Participant.$inferSelect)['role'];

export type Left =
  | { ok: true; was: 'signup' }
  | { ok: true; was: 'member'; role: Role }
  | { ok: false; reason: 'ended' | 'nothing' | 'storyteller' | 'seated' };

/**
 * The way out before the game has hold of you: a pending application is
 * dropped, and a Player or Kibitzer not yet seated leaves the game. Once
 * seated, or as a Storyteller, the Members window is the place.
 */
export const leaveGame = async (client: Client, game: typeof Game.$inferSelect, member: bigint): Promise<Left> => {
  if (game.state === 'completed') return { ok: false, reason: 'ended' };

  const pending = await getSignupByMember(game.id, member);
  if (pending) {
    await declineSignup(pending.id);
    await publish(client, [gameEvents(game.id).Changed]);
    return { ok: true, was: 'signup' };
  }

  const participant = await getParticipantByMember(game.id, member);
  if (!participant) return { ok: false, reason: 'nothing' };
  if (participant.role === 'Storyteller') return { ok: false, reason: 'storyteller' };
  if ((await getSeatOfParticipant(participant.id)) || (await getSeatHead(participant.id))) {
    return { ok: false, reason: 'seated' };
  }

  const removed = await removeMember(client, game, participant.id);
  if (!removed.ok) return { ok: false, reason: 'nothing' };
  await publish(client, [gameEvents(game.id).Changed]);
  return { ok: true, was: 'member', role: participant.role };
};
