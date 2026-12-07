import { SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { dissolve } from '../../games/hydra/heads';
import { S } from '../../../../strings';
import { playerStanding, storytellerHere } from './common';

/** `/hydra dissolve`: the seat is its lead's alone again; the other heads stay Players without one. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Break a hydra up: its lead keeps the seat, the other heads are unseated.')
  .withOption(new Option('of', SlashCommandUserOption, true).describe('Any head of the hydra'))
  .define(async (interaction, params) => {
    const member = BigInt(params.of.id);
    const found = await storytellerHere(interaction, [member]);
    if (!found) return;
    const { game, refuse, name } = found;

    const standing = await playerStanding(game.id, member);
    if (!standing?.seat || !standing.hydra) return void (await refuse(S.errors.notHead(name(member))));

    const left = await dissolve(interaction.client, game, standing.seat.id);
    await found.changed();
    await toast.ephemeral(interaction, S.proxies.hydraDissolved(left), { accent: accent.success });
  });
