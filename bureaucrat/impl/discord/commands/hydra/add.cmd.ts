import { SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { addHead } from '../../games/hydra/heads';
import { S } from '../../../../strings';
import { playerStanding, storytellerHere } from './common';

/** `/hydra add`: a Player joins the seat of another, which becomes a hydra if it was not one. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Add a Player to the seat of another, as a head of its hydra.')
  .withOption(new Option('to', SlashCommandUserOption, true).describe('Anyone who holds the seat already'))
  .withOption(new Option('member', SlashCommandUserOption, true).describe('The Player who joins it'))
  .define(async (interaction, params) => {
    const [to, member] = [BigInt(params.to.id), BigInt(params.member.id)];
    const found = await storytellerHere(interaction, [to, member]);
    if (!found) return;
    const { game, refuse, name } = found;

    const seat = (await playerStanding(game.id, to))?.seat;
    if (!seat) return void (await refuse(S.errors.notSeatedPlayer(name(to))));
    const joining = await playerStanding(game.id, member);
    if (!joining) return void (await refuse(S.errors.notRoleInGame(name(member), 'Player')));

    const result = await addHead(interaction.client, game, seat.id, joining.self.id);
    if (!result.ok) return void (await refuse(S.errors.hydraRefused[result.reason]!));

    await found.changed();
    await toast.ephemeral(
      interaction,
      S.proxies.hydraHeadAdded(name(member), seat.nickname ? `**${seat.nickname}**` : `seat ${seat.seat}`),
      { accent: accent.success },
    );
  });
