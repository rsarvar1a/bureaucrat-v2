import type { Client } from 'discord.js';
import { listHeadsLedBy, standingOf, standingOfParticipant, type Standing } from '../../../../drizzle/seat-heads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getParticipant } from '../../../../drizzle/participants';
import type { Game } from '../../../../schema/core/games.sql';
import { syncMemberOverwrite } from '../member-overwrite';
import { barredFromActing } from './rules';
import { syncTownLock } from './town';

type GameRow = typeof Game.$inferSelect;

export type { Standing };

/**
 * The one place a member is turned into whom they act as. A head of a hydra
 * acts as its seat, and the seat's whispers, votes and nominations are kept on
 * its lead, so every handler that takes an actor asks here rather than reading
 * the Participant row.
 */
export const principalOf = standingOf;
export const principalOfParticipant = standingOfParticipant;

/** Whether this member is a head whose hydra, in this game, only its lead acts for (`barredFromActing`). */
export const barredHead = async (gameId: string, member: bigint): Promise<boolean> => {
  const { hydraAuthority } = await getOrCreateGameSettings(gameId);
  if (hydraAuthority !== 'lead') return false;
  return barredFromActing(hydraAuthority, (await standingOf(gameId, member))?.isHead ?? false);
};

/** Everyone who acts as this participant: themselves and, when they lead a hydra, its other heads. */
export const membersOfPrincipal = async (participantId: string): Promise<bigint[]> => {
  const lead = await getParticipant(participantId);
  if (!lead) return [];
  return [lead.member, ...(await listHeadsLedBy(lead.id)).map((head) => head.member)];
};

/**
 * A seat's reasons for an overwrite (an open whisper) are every head's; its side of the town's thread, where the
 * town has one, is shut for the same reason (`syncTownLock`).
 */
export const syncSeatOverwrites = async (client: Client, game: GameRow, participantId: string): Promise<void> => {
  for (const member of await membersOfPrincipal(participantId)) await syncMemberOverwrite(client, game, member);
  await syncTownLock(client, game, participantId);
};
