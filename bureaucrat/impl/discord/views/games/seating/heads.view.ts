import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { confirmButton, type ConfirmState } from '../../../../../engine/discord/components/confirm';
import { dismissButton } from '../../../../../engine/discord/components/dismiss';
import { modal, field, IMAGE_TYPES } from '../../../../../engine/discord/components/modal';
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
} from '../../../../../engine/discord/elements';
import { toast } from '../../../../../engine/discord/reply';
import { getGame } from '../../../../../drizzle/games';
import { getSeat, getSeatedPlayer, listSeating, listUnseatedPlayers } from '../../../../../drizzle/seating';
import { inGuild } from '../../../guards';
import { storytells } from '../../../guards/game';
import { addHead, dissolve, makeLead, removeHead } from '../../../games/hydra/heads';
import { MAX_HEADS } from '../../../games/hydra/rules';
import { setSeat } from '../../../games/seats';
import { displayNames } from '../../queue/members';
import { GameEvents } from '../events';
import { HYDRA } from '../../../games/hydra/rules';
import { S } from '../../../../../strings';

type HeadsState = { seat: string; head: string | null } & ConfirmState<'dissolve'>;

const dismiss = dismissButton<HeadsState>()({ action: 'dismiss' });

/** Discord takes a webhook's picture from a link it fetches itself; a very large one is refused there. */
const AVATAR_LIMIT = 8 * 1024 * 1024;

const rename = modal<HeadsState>()({
  action: 'name',
  title: S.proxies.hydraNameTitle,
  fields: {
    name: field.short(S.proxies.hydraNameField, { required: false, maxLength: 60 }),
    avatar: field.short(S.proxies.hydraAvatarField, { required: false, maxLength: 400 }),
    image: field.image(S.proxies.hydraAvatarUpload, { required: false, maxFiles: 1 }),
  },
  async onSubmit(values, interaction, ctx) {
    const avatar = values['avatar']?.trim() || null;
    if (avatar && !/^https:\/\/\S+$/.test(avatar)) {
      await toast.ephemeral(interaction, S.errors.hydraAvatarNotUrl, { accent: accent.warning });
      return;
    }

    const [upload] = values['image'] ?? [];
    if (upload && (!IMAGE_TYPES.includes(upload.contentType ?? '') || upload.size > AVATAR_LIMIT)) {
      await toast.ephemeral(interaction, S.errors.hydraAvatarNotImage, { accent: accent.warning });
      return;
    }

    await interaction.deferUpdate();
    const nickname = values['name']?.trim() || null;
    // An upload wins over a link. Its own link expires, so it is posted here and that message is what is kept.
    let kept = avatar;
    if (upload) {
      const channel = interaction.channel;
      const posted = channel?.isSendable()
        ? await channel
            .send({
              content: S.proxies.hydraAvatarKept(nickname ?? HYDRA),
              files: [{ attachment: upload.url, name: upload.name }],
              allowedMentions: { parse: [] },
            })
            .catch(() => null)
        : null;
      if (!posted) {
        await toast.followUp(interaction, S.errors.hydraAvatarNotKept, { accent: accent.warning });
        return { action: 'render' };
      }
      kept = posted.url;
    }
    await setSeat(ctx.view.state!.seat, { nickname, avatar: kept });
    await ctx.notify(GameEvents.Changed);
    return { action: 'render' };
  },
});

const breakUp = confirmButton<HeadsState>()({
  action: 'dissolve',
  label: S.proxies.hydraDissolve,
  onConfirm: async (ctx, interaction) => {
    const game = await getGame(ctx.view.entityId!);
    if (game) await dissolve(interaction.client, game, ctx.view.state!.seat);
    await ctx.updateState({ 'confirming:dissolve': false, head: null });
    await ctx.notifyAll(GameEvents.Changed);
  },
});

/**
 * Ephemeral, opened from a picked seat: who shares it. Adding a head makes
 * the seat a hydra; its name is the seat's nickname. Reading is ungated, as in
 * every pane; each change needs a Storyteller.
 */
export default createView<HeadsState>()({
  id: 'gseatheads',
  idParams: [],
  events: {},
  defaultState: { seat: '', head: null },
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: {
    '*': [inGuild],
    add: [storytells],
    name: [storytells],
    'name-submit': [storytells],
    lead: [storytells],
    remove: [storytells],
    dissolve: [storytells],
    'dissolve-confirm': [storytells],
  },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const [game, row] = await Promise.all([getGame(view.entityId!), getSeatedPlayer(view.state!.seat)]);
    if (!game || !row) {
      return v2(linear(text(S.proxies.hydraSeatGone), separator(), dismiss.row(view)).setAccentColor(accent.warning));
    }

    // Before Start a Player seated alone may fold their seat into this one; afterwards only the unseated may join.
    const [unseated, seated] = await Promise.all([
      listUnseatedPlayers(game.id),
      game.state === 'signups' ? listSeating(game.id) : [],
    ]);
    const alone = seated.filter((r) => r.seat.id !== row.seat.id && r.seat.player !== null && r.heads.length === 0);
    const candidates = [
      ...unseated.map((p) => ({ id: p.id, member: p.member, note: S.proxies.hydraCandidateUnseated })),
      ...alone.map((r) => ({
        id: r.seat.player!,
        member: r.member!,
        note: S.proxies.hydraCandidateSeated(r.seat.seat),
      })),
    ].slice(0, 25);

    const sharing = row.member === null ? [] : [{ id: row.seat.player!, member: row.member }, ...row.heads];
    const names = await displayNames(
      client,
      game.guild,
      [...sharing, ...candidates].map((p) => p.member),
    );
    const called = (member: bigint) => names[String(member)] ?? String(member);

    const room = MAX_HEADS - sharing.length;
    const head = row.heads.find((h) => h.id === view.state?.head) ?? null;
    const lines =
      row.member === null
        ? [S.proxies.hydraEmptySeat]
        : [
            sharing.map((p, i) => `${i + 1}. ${called(p.member)}${i === 0 ? S.proxies.hydraLeadMark : ''}`).join('\n'),
            S.proxies.hydraPaneNote,
          ];

    return v2(
      linear(
        text(S.proxies.hydraPaneTitle(row.seat.seat, row.seat.nickname)),
        ...lines.map((line) => text(line)),
        separator(),
        selectRow(
          candidates.length === 0 || room <= 0 || row.member === null
            ? select(view.customId('add'), room <= 0 ? S.proxies.hydraFull : S.proxies.hydraNobodyToAdd)
                .setDisabled(true)
                .addOptions({ label: '—', value: 'none' })
            : select(view.customId('add'), S.proxies.hydraAdd)
                .setMinValues(1)
                .setMaxValues(Math.min(room, candidates.length))
                .addOptions(candidates.map((c) => ({ label: called(c.member), description: c.note, value: c.id }))),
        ),
        ...(row.heads.length === 0
          ? []
          : [
              selectRow(
                select(view.customId('pick'), S.proxies.hydraPick).addOptions(
                  row.heads.map((h) => ({ label: called(h.member), value: h.id, default: h.id === head?.id })),
                ),
              ),
            ]),
        breakUp.isConfirming(view)
          ? breakUp.confirmRow(view)
          : buttonRow(
              button(view.customId('name'), S.proxies.hydraNameButton, ButtonStyle.Primary),
              button(view.customId('lead'), S.proxies.hydraMakeLead, ButtonStyle.Secondary).setDisabled(!head),
              button(view.customId('remove'), S.proxies.hydraRemoveHead, ButtonStyle.Secondary).setDisabled(!head),
              breakUp.button(view).setDisabled(row.heads.length === 0),
            ),
        dismiss.row(view),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,
    ...rename.interactions,
    ...breakUp.interactions,

    name: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      // What it is called now, so that saving the form unchanged changes nothing.
      const seat = await getSeat(ctx.view.state!.seat);
      await rename.show(interaction, ctx, {
        values: { name: seat?.nickname ?? '', avatar: seat?.avatar ?? '' },
      });
    },

    pick: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ head: interaction.values[0] ?? null });
      return { action: 'render' };
    },

    add: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      if (!game) return { action: 'render' };

      const refused = new Set<string>();
      for (const id of interaction.values) {
        const result = await addHead(interaction.client, game, ctx.view.state!.seat, id);
        if (!result.ok) refused.add(S.errors.hydraRefused[result.reason]!);
      }
      await ctx.notifyAll(GameEvents.Changed);
      if (refused.size > 0) await toast.followUp(interaction, [...refused].join(' '), { accent: accent.warning });
      return { action: 'render' };
    },

    lead: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      const head = ctx.view.state?.head;
      // The rows trade members, so the one picked is afterwards the old lead's.
      if (game && head && (await makeLead(game, head))) await ctx.notifyAll(GameEvents.Changed);
      await ctx.updateState({ head: null });
      return { action: 'render' };
    },

    remove: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      const head = ctx.view.state?.head;
      if (game && head) {
        await removeHead(interaction.client, game, head);
        await ctx.notifyAll(GameEvents.Changed);
      }
      await ctx.updateState({ head: null });
      return { action: 'render' };
    },
  },
});
