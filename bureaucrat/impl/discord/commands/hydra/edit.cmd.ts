import { SlashCommandStringOption, SlashCommandSubcommandBuilder } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getLastProxiedOfSeat } from '../../../../drizzle/proxies';
import { editRelayed, hydraOf } from '../../games/hydra/relay';
import { gameHere } from '../signups/here';
import { S } from '../../../../strings';

/** `/hydra edit`: any head rewrites the last thing their hydra said where the command is run. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Rewrite the last thing your hydra said in this channel or thread.')
  .withOption(new Option('text', SlashCommandStringOption, true).describe('The new message content'))
  .define(async (interaction, params) => {
    const here = await gameHere(interaction);
    if (!here) return;

    const speaker = await hydraOf(here.game.id, here.actor.id);
    const last = speaker ? await getLastProxiedOfSeat(speaker.seat.id, BigInt(interaction.channelId)) : undefined;
    const done = last ? await editRelayed(interaction.client, here.game, last, params.text) : false;

    await toast.ephemeral(interaction, done ? S.proxies.hydraEdited : S.errors.hydraNothingSaid, {
      accent: done ? accent.success : accent.warning,
    });
  });
