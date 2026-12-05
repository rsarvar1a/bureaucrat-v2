import { MessageType, type Client, type TextBasedChannel, type TextChannel, type ThreadChannel } from 'discord.js';
import { logger } from '../../../../utilities/logger';

/**
 * Where a queue's cards live, by its mode.
 *
 * `threads`: the queue card is a message in a channel and every entry card
 * sits in the one thread under it. `channel`: the queue has a channel to
 * itself, its card pinned there, the entry cards as messages beneath, and a
 * thread under each entry card for talking about that entry.
 */
export type QueueMode = 'threads' | 'channel';

type Panel = { channel: bigint; message: bigint; state: unknown };
type Card = { channel: bigint; message: bigint };

/**
 * Ensures the queue message has an associated thread for entry views.
 * Creates one if it doesn't exist. Idempotent.
 */
export const ensureEntryThread = async (
  client: Client,
  channelId: string,
  messageId: string,
  queueName: string,
): Promise<ThreadChannel> => {
  const channel = (await client.channels.fetch(channelId)) as TextChannel;
  const message = await channel.messages.fetch(messageId);

  if (message.thread) {
    return message.thread;
  }

  return message.startThread({
    name: entriesThreadName(queueName),
    autoArchiveDuration: 10080,
  });
};

export const entriesThreadName = (queueName: string) => `${queueName} — Entries`;

/**
 * The entries thread under a threads queue's card, from the id its panel
 * remembers where that still resolves (an archived thread is not in the
 * message's cache, and starting a second one on the same message is refused),
 * made otherwise.
 */
export const entriesThreadOf = async (client: Client, panel: Panel, queueName: string): Promise<ThreadChannel> => {
  const held = (panel.state as { threadId?: string | null } | null)?.threadId;
  const known = held ? await client.channels.fetch(held).catch(() => null) : null;
  if (known?.isThread()) return known;

  return ensureEntryThread(client, String(panel.channel), String(panel.message), queueName);
};

/** Discord's ceiling on a thread's name. */
const threadName = (title: string) => title.slice(0, 100);

/** A channel queue's entry card gets a thread of its own to talk in; a message's thread carries the message's id. */
export const openEntryThread = async (client: Client, card: Card, title: string): Promise<void> => {
  try {
    const channel = await client.channels.fetch(String(card.channel));
    if (!channel || channel.isThread() || !('messages' in channel)) return;

    const message = await channel.messages.fetch(String(card.message));
    if (!message.thread) await message.startThread({ name: threadName(title), autoArchiveDuration: 10080 });
  } catch (error) {
    logger.warn({ message: `Could not open a thread under entry card ${card.message}.`, error });
  }
};

/** The thread under an entry card, if it is a channel queue's and has one. */
const entryThreadOf = async (client: Client, card: Card): Promise<ThreadChannel | null> => {
  const home = await client.channels.fetch(String(card.channel)).catch(() => null);
  // A card inside a thread is a threads queue's: it has none of its own.
  if (!home || home.isThread()) return null;

  const thread = await client.channels.fetch(String(card.message)).catch(() => null);
  return thread?.isThread() ? thread : null;
};

/** Takes the entry's thread down with its card: deleting a message leaves its thread behind otherwise. */
export const closeEntryThread = async (client: Client, card: Card): Promise<void> => {
  const thread = await entryThreadOf(client, card);
  if (!thread) return;

  await thread.delete().catch((error: unknown) => {
    logger.warn({ message: `Could not delete the thread under entry card ${card.message}.`, error });
  });
};

export const renameEntryThread = async (client: Client, card: Card, title: string): Promise<void> => {
  const thread = await entryThreadOf(client, card);
  if (!thread || thread.name === threadName(title)) return;

  await thread.setName(threadName(title)).catch((error: unknown) => {
    logger.warn({ message: `Could not rename the thread under entry card ${card.message}.`, error });
  });
};

/**
 * Pins a channel queue's card, and clears the "pinned a message" notice that
 * would otherwise sit between it and the first entry. Best-effort: the queue
 * works unpinned, and the bot may lack the permission.
 */
export const pinQueueCard = async (client: Client, card: Card): Promise<void> => {
  try {
    const channel = (await client.channels.fetch(String(card.channel))) as TextBasedChannel | null;
    if (!channel || !('messages' in channel)) return;

    await channel.messages.pin(String(card.message));

    const recent = await channel.messages.fetch({ limit: 5 });
    const notice = recent.find(
      (message) =>
        message.type === MessageType.ChannelPinnedMessage && message.reference?.messageId === String(card.message),
    );
    if (notice) await notice.delete();
  } catch (error) {
    logger.warn({ message: `Could not pin queue card ${card.message}.`, error });
  }
};
