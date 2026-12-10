import {
  ChannelType,
  MessageFlags,
  SlashCommandChannelOption,
  SlashCommandSubcommandBuilder,
  type TextChannel,
} from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { listExportsOfGame } from '../../../../drizzle/game-exports';
import { getOrCreateGuildSettings } from '../../../../drizzle/guild-settings';
import { listSources } from '../../../../drizzle/offsite';
import { listQueueArchives } from '../../../../drizzle/queues';
import { actorOf } from '../../access';
import { chainOf } from '../../games/archives/categories';
import { gameOfChannel } from '../../games/offsite/adopt';
import { placeOffsiteCard, startExport } from '../../games/offsite/start';
import { readStep } from '../../games/offsite/steps';
import { S } from '../../../../strings';

/**
 * The read half of archiving (`offsite/steps.ts`): every channel across one
 * of this server's archives, the whole chain of it, read into the record,
 * which is what `/stats messages` counts from. It needs no off-server
 * archive. A channel the record does not know (an older bot's game) is
 * adopted first; a game any export has already read is left alone. Only an
 * archive the server files games into, or has mapped, is read: adopting the
 * channels of any other category would put ordinary channels on record as
 * games. Gated on `server.manage` at the gate.
 */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Read every game in an archive into the record, for stats and for copying later.')
  .withOption(
    new Option('archive', SlashCommandChannelOption)
      .describe('An archive category (default: the one this channel is in)')
      .channelTypes(ChannelType.GuildCategory),
  )
  .define(async (interaction, params) => {
    const actor = actorOf(interaction);
    const guild = interaction.guild;
    if (actor === null || !guild) {
      await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
      return;
    }
    await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
    const refuse = (message: string) => toast.ephemeral(interaction, message, { accent: accent.warning });

    const here = interaction.channel;
    const around = here?.isThread() ? here.parent?.parentId : here && 'parentId' in here ? here.parentId : null;
    const category = params.archive?.id ?? around;
    if (!category) return refuse(S.errors.notAnArchive);

    const guildId = BigInt(guild.id);
    const settings = await getOrCreateGuildSettings(guildId);
    const roots = [
      settings.archive,
      ...(await listQueueArchives(guildId)).map((queue) => queue.archive),
      ...(await listSources(guildId)).map((source) => source.category),
    ].filter((root): root is bigint => root !== null);

    const chain = await chainOf(guild, BigInt(category));
    if (!chain) return refuse(S.errors.notAnArchive);
    const links = chain.links.map((link) => link.item.id);
    let known = false;
    for (const root of new Set(roots)) {
      const other = links.includes(String(root)) ? chain : await chainOf(guild, root);
      if (other?.links.some((link) => links.includes(link.item.id))) {
        known = true;
        break;
      }
    }
    if (!known) return refuse(S.errors.notAnArchive);

    const tally = { started: 0, adopted: 0, read: 0, running: 0, skipped: 0 };
    for (const link of chain.links) {
      for (const channel of link.item.children.cache.values()) {
        if (channel.type !== ChannelType.GuildText) continue;
        const found = await gameOfChannel(channel as TextChannel, guildId, actor.id);
        if (found.game === null) {
          tally.skipped += 1;
          continue;
        }
        if (found.adopted) tally.adopted += 1;

        const step = readStep(await listExportsOfGame(found.game.id));
        if (step === 'read') tally.read += 1;
        else if (step === 'running') tally.running += 1;
        if (step !== 'start') continue;

        const result = await startExport(found.game, { copy: false, fresh: false, destination: null });
        if (!result.ok) {
          tally.skipped += 1;
          continue;
        }
        await placeOffsiteCard(interaction.client, found.game);
        tally.started += 1;
      }
    }

    await toast.ephemeral(interaction, S.offsite.readQueued(chain.base, tally), {
      accent: accent.success,
      timeoutMs: 20_000,
    });
  });
