import type { Client } from 'discord.js';
import type { SpawnTarget } from '../../../../engine/discord/views/lifecycle';
import type { WhisperRow } from '../../../../drizzle/whispers';
import { boundChannel } from '../bound-thread';
import { S } from '../../../../strings';
import { spawnByRoute } from '../create';
import { feedTouched } from '../feed/labels';
import { publish } from '../publish';
import { tellHydras } from '../hydra/speak';
import { listWhispersAmong, updateWhisper } from '../../../../drizzle/whispers';
import { withLocks } from '../../../../utilities/lock';
import { checkProposal, openWhisper, recordProposal, whisperLock, type Proposal, type Refusal } from './propose';
import { repeats } from './rules';

export const WHISPER_CARD = 'gwhisper';

/** Where a card is posted from: a person's interaction, or the client alone when a bot seat acts. */
export type CardTarget = SpawnTarget | { client: Client };

export type Posted =
  | { ok: true; kind: 'invited'; whisper: WhisperRow; channel: string }
  | { ok: true; kind: 'opened'; whisper: WhisperRow }
  | { ok: false; reason: Refusal };

/**
 * A proposal made good: a free whisper opens its thread and says nothing in
 * town; any other posts an invitation card where Configuration > Whispers
 * binds (the game channel when nowhere) for the invitees to answer.
 *
 * Asking twice makes one whisper. Everyone named is locked for the length of
 * it, so a retry, a double press or two neighbours asking each other at the
 * same moment find what the first request made and are handed that.
 */
export const proposeWhisper = (client: Client, target: CardTarget, proposal: Proposal): Promise<Posted> =>
  withLocks(
    [proposal.initiator, ...proposal.invitees].map((p) => whisperLock(p.id)),
    () => proposeUnderLock(client, target, proposal),
  );

const proposeUnderLock = async (client: Client, target: CardTarget, proposal: Proposal): Promise<Posted> => {
  const check = await checkProposal(proposal);
  if (!check.ok) return check;

  // Found before anything is written, so a game with nowhere to announce leaves no invitation behind.
  const where = proposal.free ? null : await boundChannel(client, proposal.game, 'whisperThread');
  if (!proposal.free && !where) return { ok: false, reason: 'not-running' };

  const among = await listWhispersAmong(
    proposal.game.id,
    check.day,
    [proposal.initiator, ...proposal.invitees].map((p) => p.id),
  );
  const repeat = repeats(
    among.map(({ whisper, members }) => ({
      initiator: whisper.initiator,
      async: whisper.async,
      free: whisper.free,
      state: whisper.state,
      open: members.some((m) => m.part.endedAt === null),
    })),
    { initiator: proposal.initiator.id, async: proposal.async, free: proposal.free },
  );
  if (repeat === 'duplicate') return { ok: false, reason: 'duplicate' };
  if (repeat) {
    const standing = among[repeat.same]!.whisper;
    if (!proposal.free) return { ok: true, kind: 'invited', whisper: standing, channel: where!.channel.id };
    // One that was written but never got its thread is finished now.
    const opened = standing.thread ? standing : await openWhisper(client, proposal.game, standing);
    return { ok: true, kind: 'opened', whisper: opened };
  }

  const whisper = await recordProposal(proposal, check.cost, check.day);
  if (proposal.free || !where) {
    const opened = await openWhisper(client, proposal.game, whisper);
    await publish(client, [feedTouched(proposal.game.id)]);
    return { ok: true, kind: 'opened', whisper: opened };
  }

  // Parentless, and told which game it belongs to so the game's end takes it
  // down with everything else.
  try {
    await spawnByRoute(
      WHISPER_CARD,
      { ...target, channel: where.channel },
      { entityId: whisper.id, ids: { gconfig: proposal.game.id }, state: { standings: null } },
    );
  } catch (error) {
    // An invitation nobody can see cannot be answered: it is withdrawn, so asking again starts afresh.
    await updateWhisper(whisper.id, { state: 'declined' });
    throw error;
  }

  await tellHydras(
    client,
    proposal.game,
    proposal.invitees.map((invitee) => invitee.id),
    (hydra) => S.proxies.hydraInvited(hydra, `<#${where.channel.id}>`),
  );

  await publish(client, [feedTouched(proposal.game.id)]);
  return { ok: true, kind: 'invited', whisper, channel: where.channel.id };
};
