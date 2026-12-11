import type { Client } from 'discord.js';
import { writable } from '../../../engine/discord/views/threads';
import { getOrCreateGameSettings } from '../../../drizzle/game-settings';
import { listManagedThreadsByKinds } from '../../../drizzle/managed-threads';
import {
  deleteThreadMemberships,
  insertThreadMemberships,
  listThreadsOfParticipant,
} from '../../../drizzle/managed-thread-participants';
import { listFollowersOf } from '../../../drizzle/follows';
import { listHeadsLedBy } from '../../../drizzle/seat-heads';
import { logger } from '../../../utilities/logger';
import { isVirtual } from '../../../utilities/virtual';
import type { Participant } from '../../../schema/core/people.sql';
import type { ManagedThread } from '../../../schema/core/threads.sql';

export type ParticipantRow = typeof Participant.$inferSelect;
export type ManagedThreadRow = typeof ManagedThread.$inferSelect;
type Role = ParticipantRow['role'];
type Kind = ManagedThreadRow['kind'];

/**
 * Which of a game's threads a role belongs in by default. Players join theirs by seat, not by role, and a
 * Backpacker goes where their Player does. `blind` is a game that hides its hydras' splits: an ST thread shows who
 * is in it, so a Kibitzer is left to open one rather than be handed them all.
 */
export const threadKindsForRole = (role: Role, blind = false): Kind[] => {
  switch (role) {
    case 'Storyteller':
      return ['storyteller', 'config', 'kibitz', 'ST thread', 'whisper', 'reveal', 'reactions', 'town'];
    // Their role already shows a Kibitzer every thread; joining the ST threads puts those in their list and notifies them.
    case 'Kibitzer':
      return blind ? ['kibitz', 'town'] : ['kibitz', 'ST thread', 'town'];
    case 'Player':
    case 'Backpacker':
      return [];
  }
};

export type JoinOutcome = { joined: number; failed: bigint[] };

const threadOf = async (client: Client, row: ManagedThreadRow) => {
  const channel = await client.channels.fetch(String(row.thread)).catch(() => null);
  if (!channel?.isThread()) return null;
  await writable(channel);
  return channel;
};

/**
 * Discord first, rows always. A member who has left the server or a thread
 * the bot can no longer reach is reported rather than thrown, and the row is
 * still written, because the row is what substitution and removal read.
 */
export const joinThreads = async (
  client: Client,
  participant: ParticipantRow,
  threads: ManagedThreadRow[],
): Promise<JoinOutcome> => {
  const outcome = await joinAlone(client, participant, threads);
  // The other heads of a hydra and whoever backpacks it read what its lead reads: this is the one place a new thread reaches them.
  for (const companion of await companionsOf(participant)) await joinAlone(client, companion, threads);
  return outcome;
};

/** Who goes where a Player goes: the heads of the seat they lead, and their Backpackers. A head leads nobody. */
const companionsOf = async (participant: ParticipantRow): Promise<ParticipantRow[]> =>
  participant.role === 'Player'
    ? [...(await listHeadsLedBy(participant.id)), ...(await listFollowersOf(participant.id))]
    : [];

const joinAlone = async (
  client: Client,
  participant: ParticipantRow,
  threads: ManagedThreadRow[],
): Promise<JoinOutcome> => {
  const outcome: JoinOutcome = { joined: 0, failed: [] };

  // A bot is in a thread by its row alone: the row is what its feed reads.
  for (const row of isVirtual(participant.member) ? [] : threads) {
    try {
      const thread = await threadOf(client, row);
      if (!thread) throw new Error('thread not found');
      await thread.members.add(String(participant.member));
      outcome.joined += 1;
    } catch (error) {
      logger.debug({ message: `Could not add ${participant.member} to thread ${row.thread}.`, error });
      outcome.failed.push(row.thread);
    }
  }

  await insertThreadMemberships(
    threads.map((row) => ({ game: participant.game, thread: row.id, participant: participant.id })),
  );

  return outcome;
};

/**
 * Lets somebody who is not in the game into a thread: a reader of the reveal
 * after the fact. Discord only, since there is no Participant to write a row
 * for; the thread's own membership is the record.
 */
export const admitGuest = async (client: Client, row: ManagedThreadRow, member: bigint): Promise<boolean> => {
  if (isVirtual(member)) return true;
  try {
    const thread = await threadOf(client, row);
    if (!thread) return false;
    await thread.members.add(String(member));
    return true;
  } catch (error) {
    logger.debug({ message: `Could not admit ${member} to thread ${row.thread}.`, error });
    return false;
  }
};

/** The counterpart of `admitGuest`: Discord only, no row to delete. */
export const expelGuest = async (client: Client, row: ManagedThreadRow, member: bigint): Promise<boolean> => {
  if (isVirtual(member)) return true;
  try {
    const thread = await threadOf(client, row);
    if (!thread) return false;
    await thread.members.remove(String(member));
    return true;
  } catch (error) {
    logger.debug({ message: `Could not remove ${member} from thread ${row.thread}.`, error });
    return false;
  }
};

/**
 * The game's public threads change hands: Start seats the town in them with
 * one role ping, so they carry no membership rows, and a newcomer brought in
 * by seat alone would have to find each one and join it by hand. Discord
 * only, as `admitGuest` is: the rows stay the record of the private threads.
 */
export const swapInPublicThreads = async (
  client: Client,
  gameId: string,
  incoming: ParticipantRow,
  outgoing: ParticipantRow | null,
): Promise<JoinOutcome> => {
  const outcome: JoinOutcome = { joined: 0, failed: [] };
  for (const row of await listManagedThreadsByKinds(gameId, ['public'])) {
    if (await admitGuest(client, row, incoming.member)) outcome.joined += 1;
    else outcome.failed.push(row.thread);
    if (outgoing) await expelGuest(client, row, outgoing.member);
  }
  return outcome;
};

export const leaveThreads = async (
  client: Client,
  participant: ParticipantRow,
  threads: ManagedThreadRow[],
): Promise<void> => {
  await leaveAlone(client, participant, threads);
  for (const companion of await companionsOf(participant)) await leaveAlone(client, companion, threads);
};

const leaveAlone = async (client: Client, participant: ParticipantRow, threads: ManagedThreadRow[]): Promise<void> => {
  for (const row of isVirtual(participant.member) ? [] : threads) {
    try {
      const thread = await threadOf(client, row);
      await thread?.members.remove(String(participant.member));
    } catch (error) {
      logger.debug({ message: `Could not remove ${participant.member} from thread ${row.thread}.`, error });
    }
  }

  await deleteThreadMemberships(
    participant.id,
    threads.map((row) => row.id),
  );
};

export const leaveAllThreads = async (client: Client, participant: ParticipantRow): Promise<void> =>
  leaveThreads(client, participant, await listThreadsOfParticipant(participant.id));

/**
 * Where somebody goes on arriving in a role: its private threads, and every public one, since Start's ping
 * has been and gone for anyone who arrives mid-game.
 */
export const joinByRole = async (client: Client, participant: ParticipantRow): Promise<JoinOutcome> => {
  const blind = (await getOrCreateGameSettings(participant.game)).hydraSplits === 'hidden';
  const privately = await joinThreads(
    client,
    participant,
    await listManagedThreadsByKinds(participant.game, threadKindsForRole(participant.role, blind)),
  );
  const publicly = await swapInPublicThreads(client, participant.game, participant, null);
  return { joined: privately.joined + publicly.joined, failed: [...privately.failed, ...publicly.failed] };
};
