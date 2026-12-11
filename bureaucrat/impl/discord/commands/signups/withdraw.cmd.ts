import { SlashCommandSubcommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { leaveGame } from '../../games/leave';
import { gameHere } from './here';
import { S } from '../../../../strings';

const REFUSED = {
  ended: [S.errors.gameAlreadyEnded, accent.neutral],
  nothing: [S.errors.nothingToWithdraw, accent.neutral],
  storyteller: [S.errors.storytellerCannotWithdraw, accent.warning],
  seated: [S.errors.seatedCannotWithdraw, accent.warning],
} as const;

export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Withdraw your signup, or leave the game if you are not seated yet.')
  .define(async (interaction) => {
    const here = await gameHere(interaction);
    if (!here) return;
    const { game, actor } = here;

    const left = await leaveGame(interaction.client, game, actor.id);
    if (!left.ok) {
      const [message, colour] = REFUSED[left.reason];
      await toast.ephemeral(interaction, message, { accent: colour });
      return;
    }
    await toast.ephemeral(
      interaction,
      left.was === 'signup' ? S.games.withdrawn(game.name) : S.games.left(game.name, left.role),
      { accent: accent.success },
    );
  });
