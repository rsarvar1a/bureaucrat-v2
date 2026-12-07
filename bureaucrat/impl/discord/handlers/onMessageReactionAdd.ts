import type { MessageReaction, PartialMessageReaction, PartialUser, User } from 'discord.js';
import { onReacted } from '../games/hydra/reactions';

/** A head's reaction, where splits are hidden, is shown for their hydra instead. */
export default async function onMessageReactionAdd(
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser,
) {
  await onReacted(reaction.client, reaction, user);
}
