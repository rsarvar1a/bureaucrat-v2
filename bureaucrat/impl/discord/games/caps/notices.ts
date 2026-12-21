import type { Client, SendableChannels } from 'discord.js';
import { writable } from '../../../../engine/discord/views/threads';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { replaceNotice } from '../../../../drizzle/seat-posts';
import type { Game } from '../../../../schema/core/games.sql';
import type { Seating } from '../../../../schema/core/seating.sql';
import { S } from '../../../../strings';
import { withLock } from '../../../../utilities/lock';
import { fault } from '../../errors/record';
import { spawnByRoute } from '../create';
import { overBy, tellingOf, type Claim } from './rules';

type GameRow = typeof Game.$inferSelect;
type SeatRow = Pick<typeof Seating.$inferSelect, 'id' | 'player'>;

export const WARNING_CARD = 'gcapwarning';

/**
 * Where a seat is told about its cap: its thread with the Storytellers, which
 * every head of a hydra is in and the town is not, so nothing said there
 * tells the town who holds the seat.
 */
const threadOf = async (client: Client, seat: SeatRow): Promise<SendableChannels | null> => {
  if (!seat.player) return null;
  const row = (await listThreadsOfParticipant(seat.player)).find((t) => t.kind === 'ST thread');
  const thread = row ? await client.channels.fetch(String(row.thread)).catch(() => null) : null;
  if (!thread?.isSendable()) return null;
  await writable(thread);
  return thread;
};

/**
 * Tells a seat where it stands after a message of its was counted or
 * refused. One notice at a time per seat and phase: the new one replaces the
 * last, so a seat far over its cap has one warning in its thread, not one a
 * message. Never fatal: the message it is about has already been dealt with.
 */
export const tellSeat = async (client: Client, game: GameRow, seat: SeatRow, claim: Claim): Promise<void> => {
  const telling = tellingOf(claim);
  if (!telling || !claim.counted) return;

  try {
    await withLock(`caps:${seat.id}`, async () => {
      const thread = await threadOf(client, seat);
      if (!thread) return;

      let posted: bigint;
      if (telling.kind === 'over') {
        const view = await spawnByRoute(
          WARNING_CARD,
          { client, channel: thread },
          {
            entityId: game.id,
            ids: { gconfig: game.id },
            visibility: 'public',
            state: {
              seat: seat.id,
              phase: claim.phase,
              over: overBy(telling),
              count: telling.count,
              cap: telling.cap,
              snoozed: null,
            },
          },
        );
        posted = view.message;
      } else {
        const content = telling.kind === 'reached' ? S.caps.reached(telling.cap) : S.caps.removed(telling.cap);
        posted = BigInt((await thread.send({ content, allowedMentions: { parse: [] } })).id);
      }

      const previous = await replaceNotice(seat.id, claim.phase, posted);
      // A warning's row goes with its message (`onMessageDelete`).
      if (previous !== null && previous !== posted) await thread.messages.delete(String(previous)).catch(() => null);
    });
  } catch (error) {
    fault('caps.notice', 'degraded', error, { area: 'caps', game: game.id });
  }
};
