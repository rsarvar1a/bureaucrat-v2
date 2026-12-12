import { MessageFlags, type MessageContextMenuCommandInteraction } from 'discord.js';
import { replySafely } from '../../../../engine/discord/reply';
import { menuHandlers } from '../../registry/menus';
import { logger } from '../../../../utilities/logger';
import { S } from '../../../../strings';

export default async function onMessageMenu(interaction: MessageContextMenuCommandInteraction) {
  const func = menuHandlers.get(interaction.commandName);
  if (!func) {
    logger.error({ message: `No handler found for the message menu ${interaction.commandName}.` });
    await interaction.reply({ content: S.common.commandFailedProcessing, flags: [MessageFlags.Ephemeral] });
    return;
  }
  try {
    await func(interaction);
  } catch (error) {
    logger.error({ message: `Encountered error in the message menu ${interaction.commandName}.`, error });
    await replySafely(interaction, { content: S.common.commandFailedExecuting, flags: [MessageFlags.Ephemeral] });
  }
}
