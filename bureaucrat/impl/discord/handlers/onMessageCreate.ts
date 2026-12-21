import type { Message } from 'discord.js';
import { capTyped } from '../games/caps/typed';
import { recordTyped } from '../games/feed/text';
import { onTyped } from '../games/hydra/listen';
import { onAnnotated } from '../games/topics/annotate';

/**
 * What members type is the bot's business in three cases: a head of a conjoined hydra, whom it speaks for, a
 * game that caps its seats' public messages, and a game with a bot seat in it, which reads what is said. The relay
 * goes first, so the cap counts and the feed sees what it left; a message over a hard cap is gone before the feed.
 */
export default async function onMessageCreate(message: Message) {
  await onTyped(message.client, message);
  if (await capTyped(message)) return;
  await recordTyped(message);
  // A fourth, apart from play: a message in a topic's thread that asks to be an annotation.
  await onAnnotated(message);
}
