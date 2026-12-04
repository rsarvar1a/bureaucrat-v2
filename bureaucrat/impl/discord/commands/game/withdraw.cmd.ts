import { MessageFlags, SlashCommandBooleanOption, SlashCommandSubcommandBuilder } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGameByChannel } from '../../../../drizzle/games';
import { actorOf } from '../../access';
import { isStorytellerOf } from '../../guards/game';
import { spawnByRoute } from '../../games/create';
import { S } from '../../../../strings';

/**
 * Forfeits the game this channel belongs to, through the pane this opens
 * (`gwithdraw`): it ends with no result and goes back into its queue. Open at
 * the gate and decided here, like `/game end`.
 */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Withdraw the game this channel belongs to and put it back in its queue.')
  .withOption(new Option('requeue', SlashCommandBooleanOption).describe('Put it back in the queue (default: yes)'))
  .define(async (interaction, params) => {
    const actor = actorOf(interaction);
    if (actor === null || !interaction.channelId) {
      await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
      return;
    }

    await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

    const game = await getGameByChannel(BigInt(interaction.channelId));
    if (!game || game.guild !== BigInt(interaction.guildId!)) {
      await toast.ephemeral(interaction, S.errors.noGameHere, { accent: accent.warning });
      return;
    }

    if (game.state === 'completed') {
      await toast.ephemeral(interaction, S.errors.gameAlreadyEnded, { accent: accent.neutral });
      return;
    }

    if (!(await isStorytellerOf(game, actor))) {
      await toast.ephemeral(interaction, S.errors.notGameStoryteller, { accent: accent.warning });
      return;
    }

    await spawnByRoute(
      'gwithdraw',
      { interaction },
      {
        entityId: game.id,
        ids: { gconfig: game.id },
        visibility: 'ephemeral',
        state: { requeue: params['requeue'] ?? true },
      },
    );
  });
