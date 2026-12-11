import type { Message } from 'discord.js';
import { recordTyped } from '../games/feed/text';
import { onTyped } from '../games/hydra/listen';

/**
 * What members type is the bot's business in two cases: a head of a conjoined hydra, whom it speaks for, and a
 * game with a bot seat in it, which reads what is said. The relay goes first, so the feed sees what it left.
 */
export default async function onMessageCreate(message: Message) {
  await onTyped(message.client, message);
  await recordTyped(message);
}
