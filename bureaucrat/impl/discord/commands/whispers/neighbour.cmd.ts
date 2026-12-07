import { SlashCommandSubcommandBuilder, SlashCommandIntegerOption, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent, buttonRow, linear, linkButton, text, v2 } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getManagedThread } from '../../../../drizzle/managed-threads';
import { proposeWhisper } from '../../games/whispers/post';
import { threadUrl } from '../../games/whispers/propose';
import { inviteeOf, seatCompleter, whisperContext } from './context';
import { S } from '../../../../strings';

// Stealthy by design: nothing is posted in town and nothing is spent. The
// only reply is this ephemeral, with the thread.
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Whisper with a seated neighbour for free, when the Storytellers allow it.')
  .withOption(new Option('player', SlashCommandUserOption).describe('The neighbour to whisper with'))
  .withOption(
    new Option('seat', SlashCommandIntegerOption)
      .describe('Or pick their seat from the list: how a hydra is invited')
      .completes(seatCompleter),
  )
  .define(async (interaction, params) => {
    const found = await whisperContext(interaction);
    if (!found) return;

    const named = await inviteeOf(found.game, params);
    if (!named.ok) {
      await toast.ephemeral(interaction, named.message, { accent: accent.warning });
      return;
    }
    const { invitee } = named;

    const posted = await proposeWhisper(
      interaction.client,
      { interaction },
      { game: found.game, initiator: found.me, invitees: [invitee], async: false, free: true },
    );
    if (!posted.ok) {
      await toast.ephemeral(interaction, S.errors.whisperRefused[posted.reason], { accent: accent.warning });
      return;
    }

    const thread = posted.whisper.thread ? await getManagedThread(posted.whisper.thread) : undefined;
    await interaction.editReply(
      v2(
        linear(
          text(thread ? `Your whisper is in <#${thread.thread}>.` : S.whispers.opened),
          ...(thread ? [buttonRow(linkButton('Open thread', threadUrl(found.game.guild, thread.thread)))] : []),
        ),
      ),
    );
  });
