import { SlashCommandStringOption, SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { formHydra } from '../../games/hydra/heads';
import { S } from '../../../../strings';
import { playerStanding, storytellerHere } from './common';

/** `/hydra form`: a Storyteller makes one seat of several Players, who must be in the game already. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Make a hydra of Players of the game in this channel: they share one seat.')
  .withOption(new Option('name', SlashCommandStringOption, true).describe('The name of the hydra'))
  .withOption(new Option('lead', SlashCommandUserOption, true).describe('A head; seated first if they have no seat'))
  .withOption(new Option('head2', SlashCommandUserOption, true).describe('Another head'))
  .withOption(new Option('head3', SlashCommandUserOption).describe('Another head'))
  .withOption(new Option('head4', SlashCommandUserOption).describe('Another head'))
  .withOption(new Option('head5', SlashCommandUserOption).describe('Another head'))
  .define(async (interaction, params) => {
    const picked = [params.lead, params.head2, params.head3, params.head4, params.head5]
      .filter((user) => user != null)
      .map((user) => BigInt(user.id));
    const members = [...new Set(picked)];

    const found = await storytellerHere(interaction, members);
    if (!found) return;
    const { game, refuse, name } = found;

    const standings = await Promise.all(members.map((member) => playerStanding(game.id, member)));
    const missing = members.find((_, i) => !standings[i]);
    if (missing !== undefined) return void (await refuse(S.errors.notRoleInGame(name(missing), 'Player')));

    const [lead, ...heads] = standings.map((standing) => standing!.self.id);
    const called = params.name.trim().slice(0, 60);
    const result = await formHydra(interaction.client, game, { name: called, lead: lead!, heads });
    if (!result.ok) return void (await refuse(S.errors.hydraRefused[result.reason]!));

    await found.changed();
    const joined = [members[0]!, ...result.added.map((head) => head.member)].map(name);
    const refused = [...new Set(result.refused.map((r) => S.errors.hydraRefused[r.reason]!))];
    await toast.ephemeral(
      interaction,
      S.proxies.hydraFormed(called, joined) + (refused.length > 0 ? `\n${S.proxies.hydraSomeRefused(refused)}` : ''),
      { accent: refused.length > 0 ? accent.warning : accent.success },
    );
  });
