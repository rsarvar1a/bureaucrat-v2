import type { Message } from 'discord.js';
import { recordTyped } from '../games/feed/text';
import { onTyped } from '../games/hydra/listen';
import { onAnnotated } from '../games/topics/annotate';

/**
 * What members type is the bot's business in two cases: a head of a conjoined hydra, whom it speaks for, and a
 * game with a bot seat in it, which reads what is said. The relay goes first, so the feed sees what it left.
 */
export default async function onMessageCreate(message: Message) {
  await onTyped(message.client, message);
  await recordTyped(message);
  // A third, apart from play: a message in a topic's thread that asks to be an annotation.
  await onAnnotated(message);
}
