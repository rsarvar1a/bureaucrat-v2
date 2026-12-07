import { SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { makeLead } from '../../games/hydra/heads';
import { S } from '../../../../strings';
import { playerStanding, storytellerHere } from './common';

/** `/hydra lead`: which head a grimoire upload and a substitution take the seat to belong to. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Make a head the lead of their hydra. Every head acts for the seat either way.')
  .withOption(new Option('member', SlashCommandUserOption, true).describe('The head'))
  .define(async (interaction, params) => {
    const member = BigInt(params.member.id);
    const found = await storytellerHere(interaction, [member]);
    if (!found) return;
    const { game, refuse, name } = found;

    const standing = await playerStanding(game.id, member);
    if (!standing?.hydra) return void (await refuse(S.errors.notHead(name(member))));
    if (standing.isHead) await makeLead(game, standing.self.id);

    await found.changed();
    await toast.ephemeral(interaction, S.proxies.hydraLeadChanged(name(member)), { accent: accent.success });
  });
