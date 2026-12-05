import type { Channel, Client, TextBasedChannel } from 'discord.js';
import { renderInPlace } from '../../../../engine/discord/views/events/render';
import { deleteViewMessage, destroyView, type SpawnTarget } from '../../../../engine/discord/views/lifecycle';
import { listViews, type StoredView } from '../../../../engine/discord/views/query';
import { moveViewMessage, rebindView, resubscribeTree } from '../../../../engine/discord/views/relocate';
import { injectCustomId } from '../../../../engine/discord/views/custom-id';
import { writable } from '../../../../engine/discord/views/threads';
import type { ViewRow } from '../../../../engine/discord/views/types';
import type { Spawn } from '../../../../engine/discord/views/windows';
import { listQueueEntries, moveQueueEntry } from '../../../../drizzle/queue-entries';
import { getQueue, updateQueue } from '../../../../drizzle/queues';
import type { Queue, QueueEntry } from '../../../../schema/core/queues.sql';
import { logger } from '../../../../utilities/logger';
import { closeEntryThread, entriesThreadName, entriesThreadOf, openEntryThread, pinQueueCard } from './thread';

type QueueRow = typeof Queue.$inferSelect;
type EntryRow = typeof QueueEntry.$inferSelect;

/**
 * Where the queue cards are, and moving them: a new entry's card to its
 * queue's home, an entry's card to another queue, the queue cards of a
 * channel among their own messages, and a threads queue into a channel of
 * its own.
 *
 * Discord cannot reorder messages, so a queue card never moves within a
 * channel: the queues trade messages instead, each one's panel pointed at the
 * message its new place holds. A thread belongs to its message, so the entry
 * cards are what cross, posted again under the queue's new card.
 */

// Lazy, as `games/publish.ts` has it: the registry imports every view, and the views import this.
const definitions = async () => (await import('../../registry/views')).viewDefinitions;

/** The queue's card, which every entry card hangs beneath. */
export const panelOf = async (queueId: string): Promise<StoredView | undefined> =>
  (await listViews({ route: 'queue', entityId: queueId, visibility: 'public' }))[0];

/**
 * Where a queue's entry cards and offers are posted: the channel itself for a
 * channel queue, the thread under the card otherwise, made if need be and
 * remembered on the panel so the panel's destroy takes it down.
 */
export const entryHome = async (client: Client, panel: StoredView, queue: QueueRow): Promise<TextBasedChannel> => {
  if (queue.mode === 'channel') {
    const channel = await client.channels.fetch(String(panel.channel));
    if (!channel || !('send' in channel)) throw new Error(`Queue ${queue.id} has no channel to post in.`);
    return channel as TextBasedChannel;
  }

  const thread = await entriesThreadOf(client, panel, queue.name);

  const state = (panel.state ?? {}) as { threadId?: string | null };
  if (state.threadId !== thread.id) await rebindView(panel.id, { state: { ...state, threadId: thread.id } });

  return thread as TextBasedChannel;
};

/** A new entry's card in its queue's home, with a thread of its own beneath it in a channel queue. */
export const postEntryCard = async (
  spawn: Spawn,
  origin: Extract<SpawnTarget, { interaction: unknown }> | { client: Client },
  panel: StoredView,
  queue: QueueRow,
  entry: EntryRow,
): Promise<void> => {
  const client = 'interaction' in origin ? origin.interaction.client : origin.client;
  const home = await entryHome(client, panel, queue);

  const card = await spawn('qentry', { ...origin, channel: home }, { parent: panel.id, entityId: entry.id });
  if (queue.mode === 'channel') await openEntryThread(client, card, entry.title);
};

/**
 * An entry's public cards (its own, and an offer made to it) posted again in
 * the queue's home and hung beneath `panel`, with every pane open on them
 * resubscribed to the queue they now belong to. A channel queue's entry
 * thread cannot follow its card: the old one goes and a new one opens.
 */
const carryEntryCards = async (
  client: Client,
  entry: EntryRow,
  panel: StoredView,
  queue: QueueRow,
  home: TextBasedChannel,
): Promise<void> => {
  const defs = await definitions();

  for (const route of ['qentry', 'qoffer']) {
    const def = defs.get(route);
    if (!def) continue;

    for (const card of await listViews({ route, entityId: entry.id, visibility: 'public' })) {
      const moved = await moveViewMessage(client, def, card, home);
      if (moved.parent !== panel.id) await rebindView(moved.id, { parent: panel.id });
      await resubscribeTree(moved, defs);

      if (route !== 'qentry') continue;
      await closeEntryThread(client, card);
      if (queue.mode === 'channel') await openEntryThread(client, moved, entry.title);
    }
  }
};

export type MoveEntryResult = { ok: true; offerWithdrawn: boolean } | { ok: false; reason: 'no-card' };

/**
 * Takes an entry to the back of another queue: the row, then its card into
 * that queue's home. An offer of a slot in the queue it left is withdrawn,
 * and is the caller's to make again to whoever is next.
 */
export const moveEntryToQueue = async (client: Client, entry: EntryRow, target: QueueRow): Promise<MoveEntryResult> => {
  const panel = await panelOf(target.id);
  if (!panel) return { ok: false, reason: 'no-card' };

  const home = await entryHome(client, panel, target);

  const offers = await listViews({ route: 'qoffer', entityId: entry.id });
  for (const offer of offers) {
    await deleteViewMessage(injectCustomId(offer) as ViewRow, client);
    await destroyView(offer.id);
  }

  await moveQueueEntry(entry.id, target.id);
  await carryEntryCards(client, entry, panel, target, home);

  return { ok: true, offerWithdrawn: offers.length > 0 };
};

export type ReorderCardsResult = { ok: true; moved: number } | { ok: false; reason: 'stale' };

/**
 * Puts the cards of a channel's threads queues in the order given, top first.
 * The messages stay where they are and the queues change places among them;
 * each queue that moved has its thread renamed and its entry cards posted
 * again beneath it, in queue order.
 */
export const reorderQueueCards = async (
  client: Client,
  channel: bigint,
  order: string[],
): Promise<ReorderCardsResult> => {
  const defs = await definitions();
  const queueDef = defs.get('queue');

  const panels = (await listViews({ route: 'queue', entityIds: order, visibility: 'public' }))
    .filter((panel) => panel.channel === channel)
    .sort((a, b) => (a.message < b.message ? -1 : 1));
  const byQueue = new Map(panels.map((panel) => [panel.entityId, panel]));
  if (!queueDef || order.length === 0 || panels.length !== order.length || !order.every((id) => byQueue.has(id))) {
    return { ok: false, reason: 'stale' };
  }

  // The places as they stand, read before any panel is pointed elsewhere.
  const slots = panels.map((panel) => ({
    message: panel.message,
    threadId: (panel.state as { threadId?: string | null } | null)?.threadId ?? null,
  }));

  const moving: StoredView[] = [];
  for (const [index, queueId] of order.entries()) {
    const panel = byQueue.get(queueId)!;
    const slot = slots[index]!;
    if (panel.message === slot.message) continue;

    const rebound = await rebindView(panel.id, {
      message: slot.message,
      state: { ...((panel.state ?? {}) as object), threadId: slot.threadId },
    });
    if (rebound) moving.push(rebound);
  }

  for (const panel of moving) {
    const queue = await getQueue(panel.entityId!);
    if (!queue || queue.mode !== 'threads') continue;

    try {
      const entries = await listQueueEntries(queue.id);
      const held = (panel.state as { threadId?: string | null } | null)?.threadId;

      // A place that never had a thread gets one only when there is a card to put in it.
      if (held || entries.length > 0) {
        const thread = await entryHome(client, panel, queue);
        await writable(thread as Channel);
        if (thread.isThread() && thread.name !== entriesThreadName(queue.name)) {
          await thread.setName(entriesThreadName(queue.name));
        }

        for (const entry of entries) await carryEntryCards(client, entry, panel, queue, thread);
      }

      await renderInPlace(injectCustomId(panel) as ViewRow, queueDef, client);
    } catch (error) {
      logger.error({ message: `Could not finish moving the card of queue ${queue.id}.`, error });
    }
  }

  return { ok: true, moved: moving.length };
};

export type PromoteResult = { ok: true } | { ok: false; reason: 'no-card' | 'not-threads' | 'no-channel' };

/**
 * Makes a threads queue a channel queue in `channel`: its card posted and
 * pinned there, every entry card beneath it in queue order with a thread of
 * its own, and the old card and its entries thread taken down. One way: what
 * was said in the old thread goes with it.
 */
export const promoteQueue = async (
  client: Client,
  queue: QueueRow,
  channel: TextBasedChannel,
): Promise<PromoteResult> => {
  if (queue.mode !== 'threads') return { ok: false, reason: 'not-threads' };
  if (!('send' in channel) || channel.isThread()) return { ok: false, reason: 'no-channel' };

  const panel = await panelOf(queue.id);
  const queueDef = (await definitions()).get('queue');
  if (!panel || !queueDef) return { ok: false, reason: 'no-card' };

  const oldThread = (panel.state as { threadId?: string | null } | null)?.threadId ?? null;

  // The card first, so it is the top of what the queue posts; then the mode,
  // so the entries that follow are carried as a channel queue's.
  const moved = await moveViewMessage(client, queueDef, panel, channel);
  const rebound =
    (await rebindView(moved.id, { state: { ...((moved.state ?? {}) as object), threadId: null } })) ?? moved;
  const promoted = (await updateQueue(queue.id, { mode: 'channel' })) ?? { ...queue, mode: 'channel' as const };
  await pinQueueCard(client, rebound);

  let stranded = 0;
  for (const entry of await listQueueEntries(queue.id)) {
    try {
      await carryEntryCards(client, entry, rebound, promoted, channel);
    } catch (error) {
      stranded += 1;
      logger.error({ message: `Could not carry the card of entry ${entry.id} into channel ${channel.id}.`, error });
    }
  }

  // A card that could not be carried is still in the old thread, which then stays.
  if (oldThread && stranded === 0) {
    const thread = await client.channels.fetch(oldThread).catch(() => null);
    if (thread?.isThread()) {
      await thread.delete().catch((error: unknown) => {
        logger.warn({ message: `Could not delete the old entries thread of queue ${queue.id}.`, error });
      });
    }
  }

  await renderInPlace(injectCustomId(rebound) as ViewRow, queueDef, client).catch((error: unknown) => {
    logger.warn({ message: `Could not redraw the card of queue ${queue.id} after its promotion.`, error });
  });

  return { ok: true };
};
