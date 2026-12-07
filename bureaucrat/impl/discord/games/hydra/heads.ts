import type { Client } from 'discord.js';
import { listFollowersOf, repointFollows } from '../../../../drizzle/follows';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { getParticipant, getParticipantByMember } from '../../../../drizzle/participants';
import {
  deleteSeatHead,
  getSeatHead,
  insertSeatHead,
  listHeadsLedBy,
  listHeadsOfSeat,
  standingOfParticipant,
  swapLead,
} from '../../../../drizzle/seat-heads';
import { getSeat, getSeatOfParticipant, updateSeat } from '../../../../drizzle/seating';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';
import { logger } from '../../../../utilities/logger';
import { displayNames } from '../../views/queue/members';
import { joinThreads, leaveAllThreads, type ParticipantRow } from '../membership';
import { syncMemberOverwrite } from '../member-overwrite';
import { seatPlayers, unseat } from '../seats';
import { ensureStThreadsIfRunning } from '../st-threads';
import { headRefusal, type HeadRefusal } from './rules';
import { ensureDenCards, retargetTown } from './speak';
import { ensureTown } from './town';

type GameRow = typeof Game.$inferSelect;

/** Said in the hydra's thread with the Storytellers: who shares the seat is theirs to know too. */
const tellSeat = async (
  client: Client,
  game: GameRow,
  lead: ParticipantRow,
  line: (name: (member: bigint) => string) => string,
  members: bigint[],
): Promise<void> => {
  const den = (await listThreadsOfParticipant(lead.id)).find((t) => t.kind === 'ST thread');
  if (!den) return;
  try {
    const thread = await client.channels.fetch(String(den.thread));
    if (!thread?.isSendable()) return;
    const names = await displayNames(client, game.guild, members);
    await thread.send({
      content: line((member) => names[String(member)] ?? String(member)),
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    logger.warn({ message: `Could not tell the hydra led by ${lead.member} in game ${game.id}.`, error });
  }
};

export type HeadResult = { ok: true; head: ParticipantRow; lead: ParticipantRow } | { ok: false; reason: HeadRefusal };

/**
 * A Player becomes another head of a seat: they go wherever its lead already
 * is, and from then on act as the seat. One seated alone gives their seat up
 * first, which only a game that has not started allows; their Backpackers
 * move to the seat they join.
 */
export const addHead = async (
  client: Client,
  game: GameRow,
  seatId: string,
  participantId: string,
): Promise<HeadResult> => {
  const seat = await getSeat(seatId);
  const lead = seat?.game === game.id && seat.player ? ((await getParticipant(seat.player)) ?? null) : null;
  const candidate = await getParticipant(participantId);
  const standing = candidate?.game === game.id ? await standingOfParticipant(candidate) : null;

  const refused = headRefusal({
    seat: seat?.game === game.id ? { led: lead !== null, heads: (await listHeadsOfSeat(seat.id)).length } : null,
    role: standing?.self.role,
    isHead: standing?.isHead ?? false,
    seated: standing?.seat != null,
    leads: (standing?.hydra ?? false) && !standing?.isHead,
    running: game.state !== 'signups',
  });
  if (refused) return { ok: false, reason: refused };
  if (!seat || !lead || !candidate || !standing || standing.seat?.id === seat.id) {
    return { ok: false, reason: 'no-seat' };
  }

  if (standing.seat) await unseat(client, standing.seat.id);

  const followers = await listFollowersOf(candidate.id);
  await repointFollows(candidate.id, lead.id);
  await insertSeatHead({ game: game.id, seat: seat.id, participant: candidate.id });

  const threads = await listThreadsOfParticipant(lead.id);
  for (const arriving of [candidate, ...followers]) await joinThreads(client, arriving, threads);
  await syncMemberOverwrite(client, game, candidate.member);

  await tellSeat(client, game, lead, (name) => S.proxies.headJoined(name(candidate.member)), [candidate.member]);
  // The den before the town's threads, as at Start.
  await ensureDenCards(client, game);
  await ensureTown(client, game);
  await retargetTown(client, game);

  return { ok: true, head: candidate, lead };
};

export type LeaveResult = { ok: true; head: ParticipantRow } | { ok: false; reason: 'not-head' };

/** A head other than the lead leaves the seat and its threads; they stay a Player without one. */
export const removeHead = async (client: Client, game: GameRow, participantId: string): Promise<LeaveResult> => {
  const head = await getParticipant(participantId);
  const row = head?.game === game.id ? await getSeatHead(head.id) : undefined;
  if (!head || !row) return { ok: false, reason: 'not-head' };

  const seat = await getSeat(row.seat);
  const lead = seat?.player ? await getParticipant(seat.player) : undefined;

  await leaveAllThreads(client, head);
  await deleteSeatHead(head.id);
  await syncMemberOverwrite(client, game, head.member);

  if (lead) await tellSeat(client, game, lead, (name) => S.proxies.headLeft(name(head.member)), [head.member]);

  return { ok: true, head };
};

/** Another head becomes the one the seat's record is kept on (`swapLead`); nothing a member can see changes. */
export const makeLead = async (game: GameRow, participantId: string): Promise<boolean> => {
  const row = await getSeatHead(participantId);
  const seat = row ? await getSeat(row.seat) : undefined;
  if (!seat?.player || seat.game !== game.id) return false;
  await swapLead(seat.player, participantId);
  return true;
};

/**
 * Before a hydra's lead goes (removed, or substituted out): its longest
 * standing head takes the lead, so the seat and all it has done stay. The
 * member is afterwards a head, on another row, which is what is returned;
 * the same row comes back when they led nothing shared.
 */
export const yieldLead = async (participant: ParticipantRow): Promise<ParticipantRow> => {
  const [next] = await listHeadsLedBy(participant.id);
  if (!next) return participant;
  await swapLead(participant.id, next.id);
  return (await getParticipantByMember(participant.game, participant.member)) ?? participant;
};

/** Every head but the lead leaves; the seat is one member's again and keeps its name. */
export const dissolve = async (client: Client, game: GameRow, seatId: string): Promise<number> => {
  const heads = await listHeadsOfSeat(seatId);
  for (const head of heads) await removeHead(client, game, head.id);
  return heads.length;
};

export type FormResult =
  | { ok: true; seat: string; added: ParticipantRow[]; refused: { participant: string; reason: HeadRefusal }[] }
  | { ok: false; reason: HeadRefusal };

/** A hydra from scratch: the lead is seated if they are not, the seat takes the name, and the rest join it. */
export const formHydra = async (
  client: Client,
  game: GameRow,
  hydra: { name: string | null; lead: string; heads: string[] },
): Promise<FormResult> => {
  const lead = await getParticipant(hydra.lead);
  if (!lead || lead.game !== game.id || lead.role !== 'Player') return { ok: false, reason: 'not-player' };
  if (await getSeatHead(lead.id)) return { ok: false, reason: 'already-head' };

  if (!(await getSeatOfParticipant(lead.id))) await seatPlayers(game.id, [lead.id]);
  const seat = await getSeatOfParticipant(lead.id);
  if (!seat) return { ok: false, reason: 'no-seat' };
  if (hydra.name) await updateSeat(seat.id, { nickname: hydra.name });
  await ensureStThreadsIfRunning(client, game);

  const added: ParticipantRow[] = [];
  const refused: { participant: string; reason: HeadRefusal }[] = [];
  for (const id of hydra.heads) {
    if (id === lead.id) continue;
    const result = await addHead(client, game, seat.id, id);
    if (result.ok) added.push(result.head);
    else refused.push({ participant: id, reason: result.reason });
  }

  return { ok: true, seat: seat.id, added, refused };
};
