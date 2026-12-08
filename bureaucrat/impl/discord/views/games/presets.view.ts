import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import {
  accent,
  text,
  separator,
  linear,
  buttonRow,
  button,
  select,
  selectRow,
  v2,
} from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGame } from '../../../../drizzle/games';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { inGuild } from '../../guards';
import { storytells } from '../../guards/game';
import { applyPreset } from '../../games/apply-preset';
import {
  GROUPS,
  groupOf,
  groupOptions,
  isGroup,
  isPreset,
  onlyPreset,
  presetOf,
  presetOptions,
  type GroupKey,
  type PresetKey,
} from '../../games/presets';
import { GameEvents } from './events';
import { S } from '../../../../strings';

type PresetsState = { group?: GroupKey | null; picked: PresetKey | null };

const dismiss = dismissButton<PresetsState>()({ action: 'dismiss' });

// Opened from the Configuration header before Start: pick a kind, then a
// preset of that kind where it has several, read what it is, and Apply writes its settings over the game's (`games/presets.ts`).
export default createView<PresetsState>()({
  id: 'gpresets',
  idParams: [],
  events: {},
  defaultState: { picked: null },
  subscribesTo: { render: [GameEvents.Changed], destroy: [GameEvents.Ended] },
  guards: { '*': [inGuild], group: [storytells], pick: [storytells], apply: [storytells] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const [game, settings] = await Promise.all([getGame(view.entityId!), getOrCreateGameSettings(view.entityId!)]);
    const open = game?.state === 'signups';
    const current = presetOf(settings);
    const picked = view.state?.picked ?? null;
    const group = view.state?.group ?? (picked ? groupOf(picked) : null);

    return v2(
      linear(
        text(S.presets.title),
        text(open ? S.presets.intro : S.presets.startedNote),
        ...(current ? [text(S.presets.current(S.presets.catalogue[current.key].label, current.modified))] : []),
        ...(picked
          ? [separator(), text(S.presets.picked(S.presets.catalogue[picked].label, S.presets.catalogue[picked].detail))]
          : []),
        separator(),
        selectRow(
          select(view.customId('group'), S.presets.pickGroup)
            .addOptions(groupOptions().map((option) => ({ ...option, default: option.value === group })))
            .setDisabled(!open),
        ),
        ...(group && GROUPS[group].length > 1
          ? [
              selectRow(
                select(view.customId('pick'), S.presets.pick)
                  .addOptions(presetOptions(group).map((option) => ({ ...option, default: option.value === picked })))
                  .setDisabled(!open),
              ),
            ]
          : []),
        buttonRow(
          button(view.customId('apply'), S.presets.apply, ButtonStyle.Success).setDisabled(!open || !picked),
          dismiss.button(view),
        ),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,

    group: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const chosen = interaction.values[0];
      if (isGroup(chosen)) await ctx.updateState({ group: chosen, picked: onlyPreset(chosen) });
      return { action: 'render' };
    },

    pick: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const chosen = interaction.values[0];
      if (isPreset(chosen)) await ctx.updateState({ group: groupOf(chosen), picked: chosen });
      return { action: 'render' };
    },

    apply: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const picked = ctx.view.state.picked;
      const game = await getGame(ctx.view.entityId!);
      if (!game || !picked) return { action: 'render' };

      const outcome = await applyPreset(interaction.client, game, picked);
      if (!outcome.ok) {
        await toast.followUp(
          interaction,
          outcome.reason === 'permissions' ? S.errors.hydraPermissions(outcome.missing) : S.presets.startedNote,
          { accent: accent.warning },
        );
        return { action: 'render' };
      }

      await ctx.notify(GameEvents.Changed);
      await toast.followUp(interaction, S.presets.applied(S.presets.catalogue[picked].label), {
        accent: accent.success,
      });
      return { action: 'render' };
    },
  },
});
