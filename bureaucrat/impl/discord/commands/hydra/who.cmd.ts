import { SlashCommandStringOption, SlashCommandSubcommandBuilder } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getParticipantByMember } from '../../../../drizzle/participants';
import { getProxiedByMessage } from '../../../../drizzle/proxies';
import { getSeat } from '../../../../drizzle/seating';
import { isStorytellerOf } from '../../guards/game';
import { HYDRA } from '../../games/hydra/rules';
import { gameHere } from '../signups/here';
import { mentions } from '../../views/naming';
import { S } from '../../../../strings';

/** `/hydra who`: which head wrote something a hydra said. The Storytellers' and Kibitzers' to ask; the town's never. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Learn who sent a hydra message')
  .withOption(new Option('message', SlashCommandStringOption, true).describe('A link to the message or its message ID'))
  .define(async (interaction, params) => {
    const here = await gameHere(interaction);
    if (!here) return;
    const { game, actor } = here;

    const watches =
      (await isStorytellerOf(game, actor)) || (await getParticipantByMember(game.id, actor.id))?.role === 'Kibitzer';
    if (!watches) {
      await toast.ephemeral(interaction, S.errors.hydraWhoNotYours, { accent: accent.warning });
      return;
    }

    const id = /(\d{15,})\s*$/.exec(params.message.trim())?.[1];
    const row = id ? await getProxiedByMessage(BigInt(id)) : undefined;
    if (!row || row.game !== game.id) {
      await toast.ephemeral(interaction, S.errors.hydraNotRelayed, { accent: accent.warning });
      return;
    }

    const seat = row.seat ? await getSeat(row.seat) : undefined;
    const author = (await mentions([row.author]))(row.author);
    await toast.ephemeral(interaction, S.proxies.hydraWho(author, `**${seat?.nickname ?? HYDRA}**`), {
      accent: accent.neutral,
    });
  });
