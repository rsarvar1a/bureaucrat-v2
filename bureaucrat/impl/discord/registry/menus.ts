import type { ContextMenuCommandBuilder, MessageContextMenuCommandInteraction } from 'discord.js';
import * as addToTopic from '../menus/add-to-topic';

/**
 * The message context menus (right-click → Apps), by name. There is one, so
 * they are listed by hand rather than globbed; they are published with the
 * slash commands, in the same scope.
 */
export const menus: ContextMenuCommandBuilder[] = [addToTopic.spec];

export const menuHandlers = new Map<string, (interaction: MessageContextMenuCommandInteraction) => Promise<void>>([
  [addToTopic.ADD_TO_TOPIC, addToTopic.func],
]);
