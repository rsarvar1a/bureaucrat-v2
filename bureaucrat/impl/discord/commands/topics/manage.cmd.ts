import { MessageFlags, SlashCommandSubcommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { spawnByRoute } from '../../games/create';
import { S } from '../../../../strings';

/** Who may take part in topics in this server. Gated on `server.manage` at the gate. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Set who may open topics and annotate in this server.')
  .define(async (interaction) => {
    if (!interaction.guildId) {
      await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
      return;
    }
    await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
    await spawnByRoute('topicsconfig', { interaction }, { entityId: interaction.guildId, visibility: 'ephemeral' });
  });
