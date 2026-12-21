import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { field, modal } from '../../../../../engine/discord/components/modal';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../../engine/discord/elements';
import { toast } from '../../../../../engine/discord/reply';
import { getOrCreateGameSettings, updateGameSettings } from '../../../../../drizzle/game-settings';
import { inGuild } from '../../../guards';
import { storytells } from '../../../guards/game';
import { capFrom, nextCapMode } from '../../../games/caps/rules';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

type CapsState = Record<string, never>;

// The cap itself, typed: one number that every day and every night is held to on its own; blank is no cap.
const capModal = modal<CapsState>()({
  action: 'cap',
  title: S.caps.capTitle,
  fields: {
    cap: field.short(S.caps.capField, { description: S.caps.capFieldNote, required: false, maxLength: 20 }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();

    const typed = capFrom(values['cap'] ?? '');
    if (!typed.ok) {
      await toast.followUp(interaction, S.caps.capInvalid, { accent: accent.warning });
      return { action: 'render' };
    }

    await updateGameSettings(ctx.view.entityId!, { postCap: typed.cap });
    await ctx.notify(GameEvents.Changed);
    return { action: 'render' };
  },
});

// Window C. Whether a seat's public messages are capped per phase, how the cap is held (a warning, or removal), and
// the number. Takes effect on the next message, in a running game too; the counts themselves are `/caps`.
export default createView<CapsState>()({
  id: 'gcaps',
  idParams: [],
  events: {},
  defaultState: {},
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild, storytells] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const settings = await getOrCreateGameSettings(view.entityId!);

    return v2(
      linear(
        text(S.caps.configTitle),
        text(S.caps.configNote),
        separator(),
        buttonRow(
          button(
            view.customId('mode'),
            S.caps.modeButton(settings.postCapMode),
            settings.postCapMode === 'off' ? ButtonStyle.Secondary : ButtonStyle.Success,
          ),
          button(
            view.customId('cap'),
            S.caps.capButton(settings.postCap),
            settings.postCap === null ? ButtonStyle.Secondary : ButtonStyle.Success,
          ),
        ),
      ),
    );
  },

  interactions: {
    ...capModal.interactions,

    cap: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const settings = await getOrCreateGameSettings(ctx.view.entityId!);
      await capModal.show(interaction, ctx, {
        values: { cap: settings.postCap === null ? '' : String(settings.postCap) },
      });
    },

    mode: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      // Read then write, so two Storytellers on the pane advance what is stored rather than what each last saw.
      const settings = await getOrCreateGameSettings(ctx.view.entityId!);
      await updateGameSettings(ctx.view.entityId!, { postCapMode: nextCapMode(settings.postCapMode) });
      await ctx.notify(GameEvents.Changed);

      return { action: 'render' };
    },
  },
});
