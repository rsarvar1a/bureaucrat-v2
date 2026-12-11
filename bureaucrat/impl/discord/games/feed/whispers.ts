import { getManagedThread } from '../../../../drizzle/managed-threads';
import {
  getWhisper,
  listOpenWhispers,
  listWhisperMembers,
  type WhisperMember,
  type WhisperRow,
} from '../../../../drizzle/whispers';
import type { WhisperMark } from './marks';

const markOf = async (
  whisper: WhisperRow,
  members: WhisperMember[],
  seatOf: (participant: string) => string | null,
): Promise<WhisperMark> => {
  const thread = whisper.thread ? await getManagedThread(whisper.thread) : undefined;
  return {
    whisper: whisper.id,
    state: whisper.state,
    async: whisper.async,
    free: whisper.free,
    promoting: whisper.promoting,
    from: seatOf(whisper.initiator),
    channel: thread ? String(thread.thread) : null,
    members: members.map((m) => ({
      seat: seatOf(m.participant.id),
      accepted: m.part.accepted,
      ended: m.part.endedAt !== null,
      promote: m.part.promote,
      cost: m.part.cost,
    })),
    audience: members.map((m) => m.participant.id),
  };
};

/**
 * The whispers some of `principals` are in: every one waiting or open, and
 * those of `known` that have closed since, so their end can be told once.
 */
export const whispersOf = async (
  gameId: string,
  principals: Set<string>,
  known: string[],
  seatOf: (participant: string) => string | null,
): Promise<WhisperMark[]> => {
  const open = await listOpenWhispers(gameId);
  const closed: typeof open = [];
  for (const id of known) {
    if (open.some((o) => o.whisper.id === id)) continue;
    const whisper = await getWhisper(id);
    if (whisper) closed.push({ whisper, members: await listWhisperMembers(id) });
  }
  return Promise.all(
    [...open, ...closed]
      .filter(({ members }) => members.some((m) => principals.has(m.participant.id)))
      .map(({ whisper, members }) => markOf(whisper, members, seatOf)),
  );
};

/** A whisper as its members are told of it. */
export const whisperShown = (mark: WhisperMark): Omit<WhisperMark, 'audience'> => {
  const shown: Partial<WhisperMark> = { ...mark };
  delete shown.audience;
  return shown as Omit<WhisperMark, 'audience'>;
};
