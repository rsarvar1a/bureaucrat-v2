import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../../engine/discord/elements';
import { toast } from '../../../../../engine/discord/reply';
import type { ViewInteraction } from '../../../../../engine/discord/views/types';
import { getGame } from '../../../../../drizzle/games';
import { getOrCreateGameSettings, updateGameSettings } from '../../../../../drizzle/game-settings';
import { inGuild } from '../../../guards';
import { storytells } from '../../../guards/game';
import { missingVoicePermissions } from '../../../games/hydra/relay';
import { hydraModes, townThreads } from '../../../games/hydra/rules';
import { ensureDenCards, retargetTown } from '../../../games/hydra/speak';
import { ensureTown } from '../../../games/hydra/town';
import { syncPlayerOverwrites } from '../../../games/member-overwrite';
import { syncPlayersOverwrite } from '../../../games/roles';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

type HydraConfigState = Record<string, never>;
type GameRow = NonNullable<Awaited<ReturnType<typeof getGame>>>;

/** Speaking for a hydra takes a webhook and the deletion of what its heads type: refused, and said why, while the bot cannot. */
const mayMask = async (interaction: ViewInteraction, game: GameRow): Promise<boolean> => {
  const missing = await missingVoicePermissions(interaction.client, game);
  if (missing.length === 0) return true;
  await toast.followUp(interaction, S.errors.hydraPermissions(missing), { accent: accent.warning });
  return false;
};

/** What a running game has to catch up on once how its hydras speak has changed. */
const apply = async (interaction: ViewInteraction, game: GameRow): Promise<void> => {
  if (game.state !== 'running') return;
  await ensureTown(interaction.client, game);
  await ensureDenCards(interaction.client, game);
  await retargetTown(interaction.client, game);
  await syncPlayersOverwrite(interaction.client, game);
  await syncPlayerOverwrites(interaction.client, game);
};

// Window C. How seats that several members share appear and act: whether a
// hydra speaks as one, how what a head types gets said, whether the town is
// told who is in it, who acts for it, and where the town talks. Forming
// hydras is the Seating tab's (`gseatheads`).
export default createView<HydraConfigState>()({
  id: 'ghydraconfig',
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
    const hidden = settings.hydraSplits === 'hidden';

    return v2(
      linear(
        text(S.proxies.hydraConfigTitle),
        text(
          [
            S.proxies.hydraVoiceNote(hydraModes(settings).voice),
            ...(hidden ? [S.proxies.hydraSplitsNote] : []),
            ...(townThreads(settings) ? [S.proxies.hydraTownNote] : []),
            ...(settings.hydraAuthority === 'lead' ? [S.proxies.hydraAuthorityNote] : []),
          ].join('\n\n'),
        ),
        text(S.proxies.hydraNoneNote),
        separator(),
        buttonRow(
          button(
            view.customId('voice'),
            S.proxies.hydraVoiceButton(settings.hydraVoice),
            settings.hydraVoice === 'conjoined' ? ButtonStyle.Success : ButtonStyle.Secondary,
          ).setDisabled(hidden),
          button(
            view.customId('relay'),
            S.proxies.hydraRelayButton(settings.hydraRelay),
            ButtonStyle.Secondary,
          ).setDisabled(settings.hydraVoice !== 'conjoined' || hidden),
          button(
            view.customId('authority'),
            S.proxies.hydraAuthorityButton(settings.hydraAuthority),
            settings.hydraAuthority === 'lead' ? ButtonStyle.Success : ButtonStyle.Secondary,
          ),
        ),
        buttonRow(
          button(
            view.customId('splits'),
            S.proxies.hydraSplitsButton(settings.hydraSplits),
            hidden ? ButtonStyle.Success : ButtonStyle.Secondary,
          ),
          button(
            view.customId('town'),
            S.proxies.hydraTownButton(settings.hydraTown),
            townThreads(settings) ? ButtonStyle.Success : ButtonStyle.Secondary,
          ).setDisabled(!hidden),
        ),
      ),
    );
  },

  interactions: {
    voice: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      if (!game) return { action: 'render' };
      const settings = await getOrCreateGameSettings(game.id);
      // Hidden splits hold the voice where it is (`hydraModes`).
      if (settings.hydraSplits === 'hidden') return { action: 'render' };
      if (settings.hydraVoice === 'separable' && !(await mayMask(interaction, game))) return { action: 'render' };

      await updateGameSettings(game.id, {
        hydraVoice: settings.hydraVoice === 'separable' ? 'conjoined' : 'separable',
      });
      await apply(interaction, game);
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },

    relay: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      if (!game) return { action: 'render' };
      const settings = await getOrCreateGameSettings(game.id);
      if (settings.hydraSplits === 'hidden') return { action: 'render' };

      await updateGameSettings(game.id, { hydraRelay: settings.hydraRelay === 'in-place' ? 'den' : 'in-place' });
      // Whether a head may type in town follows where the hydras speak from.
      await apply(interaction, game);
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },

    authority: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const settings = await getOrCreateGameSettings(ctx.view.entityId!);
      await updateGameSettings(ctx.view.entityId!, {
        hydraAuthority: settings.hydraAuthority === 'any' ? 'lead' : 'any',
      });
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },

    // Hiding who is in which hydra takes the voice and the relay with it; showing them again leaves those as they are.
    splits: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      if (!game) return { action: 'render' };
      const settings = await getOrCreateGameSettings(game.id);

      if (settings.hydraSplits === 'known') {
        if (!(await mayMask(interaction, game))) return { action: 'render' };
        const modes = hydraModes({ ...settings, hydraSplits: 'hidden' });
        await updateGameSettings(game.id, { hydraSplits: 'hidden', hydraVoice: modes.voice, hydraRelay: modes.relay });
      } else {
        await updateGameSettings(game.id, { hydraSplits: 'known' });
      }
      await apply(interaction, game);
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },

    // Only a game that hides its splits has the choice: elsewhere a head types in town as anyone does.
    town: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      if (!game) return { action: 'render' };
      const settings = await getOrCreateGameSettings(game.id);
      if (settings.hydraSplits !== 'hidden') return { action: 'render' };

      await updateGameSettings(game.id, { hydraTown: !settings.hydraTown });
      await apply(interaction, game);
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },
  },
});
