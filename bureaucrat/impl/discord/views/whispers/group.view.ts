import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import {
  accent,
  text,
  linear,
  select,
  selectRow,
  userSelectRow,
  userSelect,
  v2,
} from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGame } from '../../../../drizzle/games';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getParticipant } from '../../../../drizzle/participants';
import { getPrincipalByMember } from '../../../../drizzle/seat-heads';
import { getSeat, listSeating } from '../../../../drizzle/seating';
import { actorOf } from '../../access';
import { inGuild } from '../../guards';
import { barredHead } from '../../games/hydra/principal';
import { proposeWhisper } from '../../games/whispers/post';
import { masker } from '../games/hydra/mask';
import { seatLabel, seatMembers } from '../games/seating/render';
import { displayNames } from '../queue/members';
import { S } from '../../../../strings';

type GroupPickState = { async: boolean };

/** Discord caps a user select at 25; a whisper this wide is a town meeting. */
const MAX_INVITEES = 10;

/**
 * The picker behind `/whispers group`: a slash command cannot take several
 * users at once, so the command answers with this ephemeral and the select
 * does the asking. One pick posts the invitation and the picker goes away.
 */
export default createView<GroupPickState>()({
  id: 'gwhispergroup',
  idParams: [],
  events: {},
  defaultState: { async: false },
  subscribesTo: { render: [], destroy: [] },
  guards: { '*': [inGuild] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const game = await getGame(view.entityId!);
    const asking = text(`Who do you want to whisper with?${view.state?.async ? ' *(async)*' : ''}`);
    const hidden = game ? (await getOrCreateGameSettings(game.id)).hydraSplits === 'hidden' : false;
    if (!game || !hidden) {
      return v2(
        linear(
          asking,
          userSelectRow(
            userSelect(view.customId('pick'), 'Pick the players').setMinValues(1).setMaxValues(MAX_INVITEES),
          ),
        ),
      );
    }

    // Who is in which hydra is hidden: the seats are picked, each under the name the town knows it by.
    const mine = view.member ? (await getPrincipalByMember(game.id, view.member))?.id : undefined;
    const rows = (await listSeating(game.id))
      .filter((row) => row.seat.player !== null && row.seat.player !== mine)
      .map(masker('mask'))
      .slice(0, 25);
    const names = await displayNames(client, game.guild, seatMembers(rows));
    return v2(
      linear(
        asking,
        selectRow(
          rows.length === 0
            ? select(view.customId('pick'), 'Nobody is seated')
                .setDisabled(true)
                .addOptions({ label: '—', value: 'none' })
            : select(view.customId('pick'), 'Pick the seats')
                .setMinValues(1)
                .setMaxValues(Math.min(MAX_INVITEES, rows.length))
                .addOptions(rows.map((row) => ({ label: seatLabel(row, names).slice(0, 100), value: row.seat.id }))),
        ),
      ),
    );
  },

  interactions: {
    pick: async (interaction, ctx) => {
      if (!interaction.isUserSelectMenu() && !interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const actor = actorOf(interaction);
      const game = await getGame(ctx.view.entityId!);
      const me = actor && game ? await getPrincipalByMember(game.id, actor.id) : undefined;
      if (!game || !me) {
        await toast.followUp(interaction, S.errors.notInGame, { accent: accent.warning });
        return { action: 'destroy' };
      }
      if (await barredHead(game.id, actor!.id)) {
        await toast.followUp(interaction, S.errors.hydraLeadOnly, { accent: accent.warning });
        return { action: 'destroy' };
      }

      // A game that hides its splits refuses a pick by member: only a stale picker could send one.
      const hidden = (await getOrCreateGameSettings(game.id)).hydraSplits === 'hidden';
      if (hidden !== interaction.isStringSelectMenu()) return { action: 'render' };

      // Two heads of one hydra are one invitation, to their seat.
      const picked = interaction.isStringSelectMenu()
        ? await Promise.all(
            interaction.values.map(async (seatId) => {
              const seat = await getSeat(seatId);
              return seat?.player && seat.game === game.id ? getParticipant(seat.player) : undefined;
            }),
          )
        : await Promise.all(interaction.values.map((id) => getPrincipalByMember(game.id, BigInt(id))));
      const invitees = picked.filter((p, i) => !p || picked.findIndex((q) => q?.id === p.id) === i);
      if (invitees.some((p) => !p)) {
        await toast.followUp(interaction, S.errors.whisperRefused['invitee-not-player'], { accent: accent.warning });
        return { action: 'render' };
      }

      const posted = await proposeWhisper(
        interaction.client,
        { interaction },
        {
          game,
          initiator: me,
          invitees: invitees.map((p) => p!),
          async: ctx.view.state?.async ?? false,
          free: false,
        },
      );
      await toast.followUp(
        interaction,
        posted.ok && posted.kind === 'invited'
          ? S.whispers.invited(posted.channel)
          : posted.ok
            ? S.whispers.opened
            : S.errors.whisperRefused[posted.reason],
        {
          accent: posted.ok ? accent.success : accent.warning,
        },
      );

      return posted.ok ? { action: 'destroy' } : { action: 'render' };
    },
  },
});
