import { SlashCommandSubcommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { spawnByRoute } from '../../games/create';

// A Manager's (`commandAccess`): every queue's settings, entry order and card order from one pane.
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe("Manage this server's queues: settings, entry order and card order.")
  .define(async (interaction) => {
    await spawnByRoute('qadmin', { interaction }, { entityId: interaction.guildId!, visibility: 'ephemeral' });
  });
