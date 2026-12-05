import { ButtonStyle, type ButtonBuilder } from 'discord.js';
import { button, buttonRow } from '../../../../../engine/discord/elements';
import type { InteractionHandler, ViewRow } from '../../../../../engine/discord/views/types';
import { S } from '../../../../../strings';
import type { AdminTab } from './tabs';

/**
 * A pane that `/queues manage` turned into (`ctx.become`) says so in its
 * state, and offers the way back beside its Dismiss: navigation, so the row
 * is still the pane's own and no action shares it.
 */
export type HostedState = { from?: AdminTab | null };

export const BACK = 'queues';

export const lastRow = <S extends HostedState>(view: ViewRow<S>, dismiss: ButtonBuilder, ...before: ButtonBuilder[]) =>
  buttonRow(
    ...before,
    ...(view.state?.from
      ? [button(view.customId(BACK as Parameters<typeof view.customId>[0]), S.queues.allQueues, ButtonStyle.Secondary)]
      : []),
    dismiss,
  );

/** Back to the list it was picked from, on the tab it was picked on. */
export const back: InteractionHandler<HostedState> = async (interaction, ctx) => {
  if (!interaction.isMessageComponent() || !interaction.guildId) return;

  await ctx.become('qadmin', { entityId: interaction.guildId, state: { tab: ctx.view.state?.from ?? 'settings' } });
};
