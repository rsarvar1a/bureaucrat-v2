import { AttachmentBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../engine/discord/elements';
import { getGame } from '../../../../drizzle/games';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { listSeating } from '../../../../drizzle/seating';
import { actorOf } from '../../access';
import { inGuild } from '../../guards';
import { isStorytellerOf } from '../../guards/game';
import { namer } from '../naming';
import { GameEvents } from './events';
import { seatingDetails } from './seating/details';
import { roleLook, seatMembers, seatName, townSquare } from './seating/render';
import { publishedSquare, type SquareRow } from '../../games/published';
import { grimoireState } from '../../games/grimoire-state';
import { channelName } from '../../games/names';
import { displayNames } from '../queue/members';
import { publishedLine } from './seating/published-line';
import { characterChoices } from './seating/roles';
import { getScriptSummary } from '../../../../drizzle/scripts';
import { maskFor } from './hydra/mask';
import { pack } from '../../../../../frontend/shared/clocktower/pack';
import { S } from '../../../../strings';

type TownSquareState = Record<string, never>;

/**
 * The players' town square: a public message in the thread Configuration >
 * Seating binds it to. It shows the seating as last **published**, so a death
 * marked during the night stays with the Storytellers until they say; with
 * roles live, role changes alone come through at once. States and travelers'
 * roles are public; every other role stays with the Storytellers, unless they
 * expose roles, when Details tells each player their own. Details shows a
 * Storyteller or Kibitzer the whole chart as it stands.
 *
 * It listens to Changed as well as Published for the roles-live case, and
 * repaints the same square otherwise.
 */
export default createView<TownSquareState>()({
  id: 'gtownsquare',
  idParams: [],
  events: {},
  defaultState: {},
  subscribesTo: { render: [GameEvents.Changed, GameEvents.Published], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const game = await getGame(view.entityId!);
    if (!game) return v2(linear(text('Game not found.')).setAccentColor(accent.danger));

    const [live, settings, script] = await Promise.all([
      listSeating(game.id),
      getOrCreateGameSettings(game.id),
      getScriptSummary(game.id),
    ]);
    const hide = maskFor(settings);
    const rows = publishedSquare(settings.publishedSeating, live, settings.rolesLive)?.map(hide) ?? null;
    const name = await namer(client, game.guild, view.channel, seatMembers(rows ?? []));
    const look = roleLook(client, game.guild, characterChoices(script?.json));

    return {
      ...v2(
        linear(
          text(`### ${game.name}`),
          text(rows ? townSquare(rows, look, name, (row) => row.seat.traveler) : S.errors.seatingUnpublished),
          text(publishedLine(settings.publishedAt)),
          separator(),
          buttonRow(
            button(view.customId('details'), 'Details', ButtonStyle.Secondary),
            button(view.customId('live'), 'Download grimoire', ButtonStyle.Secondary).setDisabled(!rows),
          ),
        ),
      ),
      // The square repaints on every change: mentions name, never ping.
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    details: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const game = await getGame(ctx.view.entityId!);
      if (!game) return;

      const payload = await seatingDetails(
        interaction.client,
        game,
        interaction.channelId,
        BigInt(interaction.user.id),
      );
      await interaction.reply({ ...payload, flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral] });
    },

    // The game as a state the grimoire at bureaucrat.app loads. Anyone may take the published
    // square: seats, life states and Travelers' roles, nothing of the grimoire. A Storyteller is
    // given the seating as it stands, true roles and all; the reply is theirs alone either way.
    live: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

      const game = await getGame(ctx.view.entityId!);
      if (!game) {
        await interaction.editReply(S.errors.notHere);
        return;
      }

      const actor = actorOf(interaction);
      const whole = actor !== null && (await isStorytellerOf(game, actor));
      const [live, settings, script] = await Promise.all([
        listSeating(game.id),
        getOrCreateGameSettings(game.id),
        getScriptSummary(game.id),
      ]);
      const hide = maskFor(settings);
      const rows: SquareRow[] | null = whole
        ? live
        : (publishedSquare(settings.publishedSeating, live, settings.rolesLive)?.map(hide) ?? null);
      if (!rows) {
        await interaction.editReply(S.errors.seatingUnpublished);
        return;
      }

      const names = await displayNames(interaction.client, game.guild, seatMembers(rows));
      const packed = await pack(
        grimoireState(
          game.name,
          rows,
          (row) => (row.seat.nickname === null && row.member === null ? `Seat ${row.seat.seat}` : seatName(row, names)),
          script?.json ?? null,
          characterChoices(script?.json),
          whole,
        ),
      );

      await interaction.editReply({
        // A message holds 2000 characters; the file is the state whatever its length.
        content: S.games.grimoireDownload(packed.length <= 1700 ? packed : null, whole),
        files: [new AttachmentBuilder(Buffer.from(packed), { name: `${channelName(game.name)}.grimoire` })],
      });
    },
  },
});
