import { MessageFlags, SlashCommandStringOption, SlashCommandSubcommandBuilder } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { actorOf } from '../../access';
import { annotates } from '../../games/topics/access';
import { archivedGameAt } from '../../games/topics/place';
import { openTopic } from '../../games/topics/open';
import { BRIEF_MAX } from '../../games/topics/rules';
import { S } from '../../../../strings';

/**
 * Open at the gate: the handler decides by where it is run (an ended game's
 * channel or a copy of one, or a thread of either) and by who the server
 * lets take part in topics (`/topics manage`).
 */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Open a thread of commentary on this archived game.')
  .withOption(
    new Option('brief', SlashCommandStringOption, true).describe('What the topic is about, in a sentence or two'),
  )
  .define(async (interaction, params) => {
    if (!interaction.inGuild() || !interaction.channel) {
      await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
      return;
    }
    await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

    const brief = params['brief'].trim().slice(0, BRIEF_MAX);
    if (!brief) {
      await toast.ephemeral(interaction, S.errors.briefNeeded, { accent: accent.warning });
      return;
    }
    const guild = BigInt(interaction.guildId);
    const actor = actorOf(interaction);
    if (actor === null || !(await annotates(guild, actor))) {
      await toast.ephemeral(interaction, S.errors.notAnnotator, { accent: accent.warning });
      return;
    }
    const parent = interaction.channel.isThread() ? interaction.channel.parentId : null;
    const place = await archivedGameAt(guild, BigInt(interaction.channelId), parent ? BigInt(parent) : null);
    if (!place) {
      await toast.ephemeral(interaction, S.errors.notAnEndedGame, { accent: accent.warning, timeoutMs: 10_000 });
      return;
    }

    const topic = await openTopic(interaction.client, place, guild, brief, BigInt(interaction.user.id));
    if (!topic) {
      await toast.ephemeral(interaction, S.errors.topicNotOpened, { accent: accent.warning });
      return;
    }
    await toast.ephemeral(interaction, S.topics.opened(topic.thread), { accent: accent.success, timeoutMs: 15_000 });
  });
