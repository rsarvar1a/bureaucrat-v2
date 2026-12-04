import { SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getParticipantByMember } from '../../../../drizzle/participants';
import { isStorytellerOf } from '../../guards/game';
import { promoteBackpacker } from '../../games/backpack';
import { publish } from '../../games/publish';
import { gameEvents } from '../../views/games/events';
import { namer } from '../../views/naming';
import { S } from '../../../../strings';
import { gameHere } from './common';

/** `/backpack promote`: a Storyteller widens a Backpacker's view to a Kibitzer's. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Make a Backpacker of the game in this channel a Kibitzer, who sees everything.')
  .withOption(new Option('member', SlashCommandUserOption, true).describe('The Backpacker'))
  .define(async (interaction, params) => {
    const found = await gameHere(interaction);
    if (!found) return;
    const { game, actor, refuse } = found;
    if (!(await isStorytellerOf(game, actor))) return void (await refuse(S.errors.notGameStoryteller));

    const member = BigInt(params['member'].id);
    const who = (await namer(interaction.client, game.guild, interaction.channelId, [member]))(member);

    const participant = await getParticipantByMember(game.id, member);
    const result = participant ? await promoteBackpacker(interaction.client, game, participant.id) : null;
    if (!result?.ok) return void (await refuse(S.proxies.notBackpacker(who)));

    await publish(interaction.client, [gameEvents(game.id).Changed]);
    await toast.ephemeral(interaction, S.proxies.backpackPromoted(who), { accent: accent.success });
  });
