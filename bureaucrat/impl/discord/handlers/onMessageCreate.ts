import type { Message } from 'discord.js';
import { onTyped } from '../games/hydra/listen';

/** What members type is the bot's business in one case: a head of a conjoined hydra, whom it speaks for. */
export default async function onMessageCreate(message: Message) {
  await onTyped(message.client, message);
}
