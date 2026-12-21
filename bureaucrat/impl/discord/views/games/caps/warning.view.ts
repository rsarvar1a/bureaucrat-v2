import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { field, modal } from '../../../../../engine/discord/components/modal';
import { accent, text, linear, buttonRow, button, v2 } from '../../../../../engine/discord/elements';
import { toast } from '../../../../../engine/discord/reply';
import type { ViewGuard } from '../../../../../engine/discord/views/types';
import { standingOf } from '../../../../../drizzle/seat-heads';
import { snoozeSeatPosts } from '../../../../../drizzle/seat-posts';
import { inGuild } from '../../../guards';
import { snoozeOf } from '../../../games/caps/rules';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

/** The seat and phase the warning is about, the figures as they stood when it was posted, and its snooze once it has one. */
type WarningState = { seat: string; phase: string; over: number; count: number; cap: number; snoozed: number | null };

/** The warning is the seat's to quiet: any of its heads, and nobody else who reads the thread. */
const ofSeat: ViewGuard = async (interaction, ctx) => {
  const state = ctx.view.state as WarningState | null;
  const standing = ctx.view.entityId ? await standingOf(ctx.view.entityId, BigInt(interaction.user.id)) : undefined;
  return standing?.seat && standing.seat.id === state?.seat ? true : S.caps.snoozeNotYours;
};

const form = modal<WarningState>()({
  action: 'snooze',
  title: S.caps.snoozeTitle,
  fields: { more: field.short(S.caps.snoozeField, { maxLength: 20, placeholder: S.caps.snoozeHint }) },
  onSubmit: async (values, interaction, ctx) => {
    const more = snoozeOf(values.more);
    if (more === null) {
      await toast.ephemeral(interaction, S.caps.snoozeInvalid, { accent: accent.warning });
      return { action: 'noop' };
    }
    if (interaction.isFromMessage()) await interaction.deferUpdate();

    const state = ctx.view.state;
    // From where the count stands now, not where it stood when the warning was posted.
    await snoozeSeatPosts(state.seat, state.phase, more);
    await ctx.updateState({ snoozed: more });
    return { action: 'render' };
  },
});

/**
 * A soft cap's warning, in a seat's thread with the Storytellers
 * (`games/caps/notices.ts` posts it and takes the last one down). Snooze asks
 * for a number and keeps the warnings away until the seat has sent that many
 * more. It shows the figures it was posted with and never redraws on the
 * game's events: the next message over the cap brings a new one.
 */
export default createView<WarningState>()({
  id: 'gcapwarning',
  idParams: [],
  events: {},
  defaultState: { seat: '', phase: '', over: 0, count: 0, cap: 0, snoozed: null },
  subscribesTo: { detach: [GameEvents.Ended] },
  guards: { '*': [inGuild], snooze: [ofSeat], 'snooze-submit': [ofSeat] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const state = view.state;
    const lines = [text(S.caps.over(state.over)), text(S.caps.overDetail(state.count, state.cap))];

    return {
      ...v2(
        (state.snoozed !== null
          ? linear(...lines, text(S.caps.snoozed(state.snoozed)))
          : linear(...lines, buttonRow(button(view.customId('snooze'), S.caps.snooze, ButtonStyle.Secondary)))
        ).setAccentColor(accent.warning),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...form.interactions,

    snooze: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await form.show(interaction, ctx);
    },
  },
});
