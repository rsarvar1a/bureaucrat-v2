import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGame } from '../../../../drizzle/games';
import { getQueue } from '../../../../drizzle/queues';
import { inGuild } from '../../guards';
import { storytells } from '../../guards/game';
import { offerVacancy } from '../../games/vacancy';
import { withdrawGame } from '../../games/withdraw';
import { GameEvents } from './events';
import { S } from '../../../../strings';

type WithdrawState = { requeue: boolean };

/**
 * The pane behind `/game withdraw`: what forfeiting the game does and where it
 * goes back into its queue, behind one button. Beside the stack, like `gend`.
 */
export default createView<WithdrawState>()({
  id: 'gwithdraw',
  idParams: [],
  events: {},
  defaultState: { requeue: true },
  subscribesTo: { detach: [GameEvents.Ended] },
  guards: { '*': [inGuild, storytells] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const game = await getGame(view.entityId!);
    if (!game) return v2(linear(text(S.errors.notHere)).setAccentColor(accent.warning));

    const queue = game.queue && (view.state?.requeue ?? true) ? await getQueue(game.queue) : undefined;

    return v2(
      linear(
        text(S.games.withdrawTitle(game.name)),
        text(S.games.withdrawWarning),
        text(queue ? S.games.withdrawRequeue(queue.name, queue.bounceback) : S.games.withdrawNoRequeue),
        separator(),
        buttonRow(
          button(view.customId('withdraw'), S.games.withdrawButton, ButtonStyle.Danger),
          button(view.customId('cancel'), 'Cancel', ButtonStyle.Secondary),
        ),
      ).setAccentColor(accent.danger),
    );
  },

  interactions: {
    cancel: async (interaction) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      return { action: 'destroy' };
    },

    withdraw: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      if (!game) return { action: 'destroy' };
      if (game.state === 'completed') {
        await toast.followUp(interaction, S.errors.gameAlreadyEnded, { accent: accent.neutral });
        return { action: 'destroy' };
      }

      const result = await withdrawGame(interaction.client, game, { requeue: ctx.view.state?.requeue ?? true });

      // The slot it held is free; whoever just gave it up is not asked first.
      if (game.queue) {
        await offerVacancy(ctx.spawnView, { interaction }, game.queue, result.entry ? [result.entry.id] : []);
      }

      await toast.followUp(
        interaction,
        S.games.gameWithdrawn(game.name, result.entry ? (result.queue?.name ?? null) : null),
        { accent: accent.success, timeoutMs: 15_000 },
      );

      // `Ended` has already taken this ephemeral pane down and disconnected the stack.
      return { action: 'noop' };
    },
  },
});
