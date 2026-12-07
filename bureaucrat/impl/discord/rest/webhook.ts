import type { Client, TextChannel, Webhook } from 'discord.js';
import { swallow } from '../errors/record';

/**
 * A channel's webhook for the bot to speak through under other names: the
 * one remembered, if Discord still has it, else a new one, which `remember`
 * is handed to keep. A webhook posts into a channel's threads with `threadId`.
 */
export const ensureWebhook = async (
  client: Client,
  channel: TextChannel,
  stored: bigint | null,
  remember: (id: bigint) => Promise<unknown>,
  made: { name: string; reason: string; operation: string },
): Promise<Webhook> => {
  if (stored !== null) {
    const existing = await client
      .fetchWebhook(String(stored))
      .catch(swallow(made.operation, 'ignored', null, { channel: channel.id }));
    if (existing) return existing;
  }
  const webhook = await channel.createWebhook({ name: made.name, reason: made.reason });
  await remember(BigInt(webhook.id));
  return webhook;
};
