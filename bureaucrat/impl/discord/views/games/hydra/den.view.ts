import { ButtonStyle, MessageFlags } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { text, linear, buttonRow, button, v2 } from '../../../../../engine/discord/elements';
import type { ViewGuard } from '../../../../../engine/discord/views/types';
import { inGuild } from '../../../guards';
import { hydraOf } from '../../../games/hydra/relay';
import { SAY_PANE } from '../../../games/hydra/speak';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

type DenState = { seat: string };

/** The card's own hydra: its heads, and nobody else who can read the thread. */
const head: ViewGuard = async (interaction, ctx) => {
  const speaker = ctx.view.entityId ? await hydraOf(ctx.view.entityId, BigInt(interaction.user.id)) : null;
  return speaker?.seat.id === (ctx.view.state as DenState | null)?.seat ? true : S.errors.notMaskedHead;
};

/**
 * Pinned in a conjoined hydra's own thread (`ensureDenCards`): how its heads
 * speak as the hydra. Speak opens the destination picker, the same pane as `/say`.
 */
export default createView<DenState>()({
  id: 'ghydraden',
  idParams: [],
  events: {},
  defaultState: { seat: '' },
  subscribesTo: { detach: [GameEvents.Ended] },
  guards: { '*': [inGuild], speak: [head] },

  render: async (view) =>
    v2(
      linear(
        text(S.proxies.denCard()),
        buttonRow(button(view.customId('speak'), S.proxies.denSpeak, ButtonStyle.Primary)),
      ),
    ),

  interactions: {
    speak: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
      await ctx.spawnView(SAY_PANE, { interaction }, { visibility: 'ephemeral' });
    },
  },
});
