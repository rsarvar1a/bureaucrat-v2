import type { MessageReaction, PartialMessageReaction, PartialUser, User } from 'discord.js';
import { onUnreacted } from '../games/hydra/reactions';

export default async function onMessageReactionRemove(
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser,
) {
  await onUnreacted(reaction.client, reaction, user);
}
