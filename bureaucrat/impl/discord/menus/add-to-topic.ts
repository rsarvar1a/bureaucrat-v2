import {
  ApplicationCommandType,
  ContextMenuCommandBuilder,
  InteractionContextType,
  MessageFlags,
  type MessageContextMenuCommandInteraction,
} from 'discord.js';
import { accent } from '../../../engine/discord/elements';
import { toast } from '../../../engine/discord/reply';
import { listTopicsAt } from '../../../drizzle/topics';
import { actorOf } from '../access';
import { spawnByRoute } from '../games/create';
import { annotates } from '../games/topics/access';
import { archivedGameAt, originalOf } from '../games/topics/place';
import type { AddState } from '../views/topics/add.view';
import { S } from '../../../strings';

export const ADD_TO_TOPIC = 'Add to Topic';

export const spec = new ContextMenuCommandBuilder()
  .setName(ADD_TO_TOPIC)
  .setType(ApplicationCommandType.Message)
  .setContexts(InteractionContextType.Guild);

/**
 * Right-click a message of an archived game → Apps → Add to Topic. Works on
 * the game's own messages where it was played and on their copies
 * off-server; anywhere else there is no game for the message to belong to.
 */
export const func = async (interaction: MessageContextMenuCommandInteraction): Promise<void> => {
  if (!interaction.inGuild() || !interaction.channel) {
    await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
    return;
  }
  await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
  const refuse = (message: string) =>
    toast.ephemeral(interaction, message, { accent: accent.warning, timeoutMs: 10_000 });

  const guild = BigInt(interaction.guildId);
  const channel = BigInt(interaction.channelId);
  const actor = actorOf(interaction);
  if (actor === null || !(await annotates(guild, actor))) return refuse(S.errors.notAnnotator);
  const parent = interaction.channel.isThread() ? interaction.channel.parentId : null;
  const place = await archivedGameAt(guild, channel, parent ? BigInt(parent) : null);
  if (!place) return refuse(S.errors.notAnEndedGame);

  const cited = BigInt(interaction.targetMessage.id);
  const found = await originalOf(place, channel, cited, true);
  if (!found) return refuse(S.errors.notOfAGame);
  if ((await listTopicsAt(place.game.id, place.channel)).length === 0) return refuse(S.errors.noTopicsHere);

  const state: AddState = {
    at: String(place.channel),
    guild: interaction.guildId,
    channel: interaction.channelId,
    cited: String(cited),
    original: String(found.original),
    exact: found.exact,
  };
  await spawnByRoute('topicadd', { interaction }, { entityId: place.game.id, visibility: 'ephemeral', state });
};
