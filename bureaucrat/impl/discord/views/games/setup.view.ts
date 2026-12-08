import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { stack } from '../../../../engine/discord/components/stack';
import { ButtonStyle, MessageFlags } from 'discord.js';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../engine/discord/elements';
import { getGame } from '../../../../drizzle/games';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { presetOf } from '../../games/presets';
import { S } from '../../../../strings';
import { inGuild } from '../../guards';
import { storytells } from '../../guards/game';
import { GameEvents } from './events';
import { SETUP_STRIP, type SetupTab } from './tabs';

type SetupState = { tab: SetupTab };

const strip = stack<SetupState>()({ route: 'gsetup', field: 'tab', ...SETUP_STRIP });

// Window B that is itself a header: what the game is played on and how.
// A message of its own beneath the root; its leaves open at C.
export default createView<SetupState>()({
  id: 'gsetup',
  idParams: [],
  events: {},
  defaultState: { tab: 'script' },
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild, storytells] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const [game, settings] = await Promise.all([getGame(view.entityId!), getOrCreateGameSettings(view.entityId!)]);
    const preset = presetOf(settings);

    return v2(
      linear(
        text('### Configuration'),
        ...(preset ? [text(S.presets.current(S.presets.catalogue[preset.key].label, preset.modified))] : []),
        separator(),
        ...strip.rows(view),
        // A preset is where a game starts from; a running one is changed a setting at a time.
        buttonRow(
          button(view.customId('presets'), S.presets.button, ButtonStyle.Secondary).setDisabled(
            game?.state !== 'signups',
          ),
        ),
      ).setAccentColor(accent.brand),
    );
  },

  interactions: {
    ...strip.interactions,

    presets: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
      await ctx.spawnView('gpresets', { interaction }, { visibility: 'ephemeral', state: { picked: null } });
    },
  },
});
