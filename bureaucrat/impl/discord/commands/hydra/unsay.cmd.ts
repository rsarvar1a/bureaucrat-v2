import { SlashCommandSubcommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getLastProxiedOfSeat } from '../../../../drizzle/proxies';
import { deleteRelayed, hydraOf } from '../../games/hydra/relay';
import { gameHere } from '../signups/here';
import { S } from '../../../../strings';

/** `/hydra unsay`: any head takes back the last thing their hydra said where the command is run. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Delete the last thing your hydra said in this channel or thread.')
  .define(async (interaction) => {
    const here = await gameHere(interaction);
    if (!here) return;

    const speaker = await hydraOf(here.game.id, here.actor.id);
    const last = speaker ? await getLastProxiedOfSeat(speaker.seat.id, BigInt(interaction.channelId)) : undefined;
    const done = last ? await deleteRelayed(interaction.client, here.game, last) : false;

    await toast.ephemeral(interaction, done ? S.proxies.hydraUnsaid : S.errors.hydraNothingSaid, {
      accent: done ? accent.success : accent.warning,
    });
  });
