import { SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { removeHead, yieldLead } from '../../games/hydra/heads';
import { S } from '../../../../strings';
import { playerStanding, storytellerHere } from './common';

/** `/hydra remove`: a head leaves their hydra and stays a Player without a seat; a lead hands the seat on first. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Take a head out of their hydra; they stay a Player, without a seat.')
  .withOption(new Option('member', SlashCommandUserOption, true).describe('The head'))
  .define(async (interaction, params) => {
    const member = BigInt(params.member.id);
    const found = await storytellerHere(interaction, [member]);
    if (!found) return;
    const { game, refuse, name } = found;

    const standing = await playerStanding(game.id, member);
    if (!standing?.hydra) return void (await refuse(S.errors.notHead(name(member))));

    const head = standing.isHead ? standing.self : await yieldLead(standing.self);
    const result = await removeHead(interaction.client, game, head.id);
    if (!result.ok) return void (await refuse(S.errors.notHead(name(member))));

    await found.changed();
    await toast.ephemeral(interaction, S.proxies.hydraHeadRemoved(name(member)), { accent: accent.success });
  });
