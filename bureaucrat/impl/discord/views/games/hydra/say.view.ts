import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { dismissButton } from '../../../../../engine/discord/components/dismiss';
import { field, modal } from '../../../../../engine/discord/components/modal';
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
import type { ViewGuard, ViewInteraction } from '../../../../../engine/discord/views/types';
import { getGame } from '../../../../../drizzle/games';
import { getOrCreateGameSettings } from '../../../../../drizzle/game-settings';
import { inGuild } from '../../../guards';
import { hydraOf, replyIn, speakAs } from '../../../games/hydra/relay';
import { replyTarget, silencedThere, type Destination, type DestinationKind } from '../../../games/hydra/relay-rule';
import { HYDRA } from '../../../games/hydra/rules';
import { destinationsFor, repaintDens, setTarget } from '../../../games/hydra/speak';
import { busyWhispering } from '../../../games/whispers/restrict';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

/** Where to speak, and what `/say` was given to say at once, if anything. */
export type SayState = {
  kind: DestinationKind;
  channel: string | null;
  text: string | null;
  file: { attachment: string; name: string } | null;
  /** The id of a message in the destination that what is said answers. */
  reply: string | null;
};

const dismiss = dismissButton<SayState>()({ action: 'dismiss' });

const KINDS: DestinationKind[] = ['town', 'public', 'whisper'];

/** The destination the state names among those open to the seat; the first of its kind when none is named. */
const chosen = (state: SayState | null, destinations: Destination[]): Destination | null => {
  const kind = state?.kind ?? 'town';
  const ofKind = destinations.filter((d) => d.kind === kind);
  return ofKind.find((d) => String(d.channel) === state?.channel) ?? (kind === 'town' ? (ofKind[0] ?? null) : null);
};

/** The presser's hydra in this game, while it is one the bot speaks for. */
const speakerOf = async (interaction: ViewInteraction, gameId: string | null) => {
  const game = gameId ? await getGame(gameId) : undefined;
  if (!game || game.state !== 'running') return null;
  if ((await getOrCreateGameSettings(game.id)).hydraVoice !== 'conjoined') return null;
  const speaker = await hydraOf(game.id, BigInt(interaction.user.id));
  return speaker ? { game, speaker } : null;
};

const messageUrl = (guild: bigint, channel: bigint, message: string): string =>
  `https://discord.com/channels/${guild}/${channel}/${message}`;

/** The message the state says is being answered, read from where the hydra is to speak; `gone` (and said so) when it is not there. */
const answeredIn = async (interaction: ViewInteraction, state: SayState | null, picked: Destination) => {
  if (!state?.reply) return null;
  const answered = await replyIn(interaction.client, picked.channel, state.reply);
  if (answered) return answered;
  await toast.followUp(interaction, S.errors.hydraReplyNotThere(`<#${picked.channel}>`), { accent: accent.warning });
  return 'gone' as const;
};

/**
 * Reply to…: a webhook cannot reply, so a head names the message and the
 * hydra's opens with a quote of it. A link also moves the pane to where the
 * message is; left empty, nothing is answered.
 */
const answering = modal<SayState>()({
  action: 'reply',
  title: S.proxies.sayReplyTitle,
  fields: { message: field.short(S.proxies.sayReplyField, { required: false, maxLength: 200 }) },
  async onSubmit(values, interaction, ctx) {
    const given = values['message']?.trim() ?? '';
    const target = given === '' ? null : replyTarget(given);
    const found = await speakerOf(interaction, ctx.view.entityId);
    if ((given !== '' && !target) || !found) {
      await toast.ephemeral(interaction, S.errors.hydraReplyNotMessage, { accent: accent.warning });
      return;
    }
    await interaction.deferUpdate();
    if (!target) {
      await ctx.updateState({ reply: null });
      return { action: 'render' };
    }

    const destinations = await destinationsFor(interaction.client, found.game, found.speaker.principal);
    const where = target.channel
      ? destinations.find((d) => String(d.channel) === target.channel)
      : chosen(ctx.view.state, destinations);
    if (!where || !(await replyIn(interaction.client, where.channel, target.message))) {
      await toast.followUp(interaction, S.errors.hydraReplyNotFound, { accent: accent.warning });
      return { action: 'render' };
    }
    await ctx.updateState({ kind: where.kind, channel: String(where.channel), reply: target.message });
    return { action: 'render' };
  },
});

const speaks: ViewGuard = async (interaction, ctx) =>
  (await speakerOf(interaction, ctx.view.entityId)) ? true : S.errors.notMaskedHead;

/**
 * Where a head speaks as their hydra: the town square, a public thread or
 * one of the seat's whispers. With words already given (`/say text:`) Send
 * says them there; without, the hydra's Speak card in its den is pointed
 * there, and a reply to the card is copied over, files and all.
 */
export default createView<SayState>()({
  id: 'ghydrasay',
  idParams: [],
  events: {},
  defaultState: { kind: 'town', channel: null, text: null, file: null, reply: null },
  subscribesTo: { destroy: [GameEvents.Ended] },
  guards: { '*': [inGuild], send: [speaks], await: [speaks], reply: [speaks], 'reply-submit': [speaks] },

  render: async (view, _db, client) => {
    const game = await getGame(view.entityId!);
    const speaker = game && view.member ? await hydraOf(game.id, view.member) : null;
    if (!game || !speaker) {
      return v2(linear(text(S.errors.notMaskedHead), separator(), dismiss.row(view)).setAccentColor(accent.warning));
    }

    const destinations = await destinationsFor(client, game, speaker.principal);
    const kind = view.state?.kind ?? 'town';
    const ofKind = destinations.filter((d) => d.kind === kind);
    const picked = chosen(view.state, destinations);
    const given = view.state?.text || view.state?.file;

    return v2(
      linear(
        text(S.proxies.sayTitle(speaker.seat.nickname ?? HYDRA)),
        text(
          given
            ? S.proxies.sayPreview(view.state?.text ?? null, view.state?.file?.name ?? null)
            : S.proxies.sayAwaitNote,
        ),
        ...(view.state?.reply && picked
          ? [text(S.proxies.sayReplying(messageUrl(game.guild, picked.channel, view.state.reply)))]
          : []),
        separator(),
        selectRow(
          select(view.customId('kind'), S.proxies.sayKindPlaceholder).addOptions(
            KINDS.filter((k) => destinations.some((d) => d.kind === k)).map((k) => ({
              label: S.proxies.sayKind[k],
              value: k,
              default: k === kind,
            })),
          ),
        ),
        ...(kind === 'town'
          ? []
          : [
              selectRow(
                select(view.customId('thread'), S.proxies.sayThreadPlaceholder[kind]).addOptions(
                  ofKind.slice(0, 25).map((d) => ({
                    label: d.label.slice(0, 100) || '—',
                    value: String(d.channel),
                    default: d.channel === picked?.channel,
                  })),
                ),
              ),
            ]),
        buttonRow(
          given
            ? button(view.customId('send'), S.proxies.saySend, ButtonStyle.Primary).setDisabled(!picked)
            : button(view.customId('await'), S.proxies.sayAwait, ButtonStyle.Primary).setDisabled(!picked),
          button(
            view.customId('reply'),
            view.state?.reply ? S.proxies.sayReplyChange : S.proxies.sayReply,
            ButtonStyle.Secondary,
          ),
          dismiss.button(view),
        ),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,
    ...answering.interactions,

    reply: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const { state } = ctx.view;
      const found = state?.reply ? await speakerOf(interaction, ctx.view.entityId) : null;
      const picked = found
        ? chosen(state, await destinationsFor(interaction.client, found.game, found.speaker.principal))
        : null;
      await answering.show(interaction, ctx, {
        values: { message: picked ? messageUrl(found!.game.guild, picked.channel, state!.reply!) : '' },
      });
    },

    kind: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const kind = KINDS.find((k) => k === interaction.values[0]) ?? 'town';
      await ctx.updateState({ kind, channel: null, reply: null });
      return { action: 'render' };
    },

    thread: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ channel: interaction.values[0] ?? null, reply: null });
      return { action: 'render' };
    },

    send: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const found = await speakerOf(interaction, ctx.view.entityId);
      if (!found) return { action: 'render' };
      const { game, speaker } = found;
      // Read again: a whisper may have closed since the pane was drawn.
      const picked = chosen(ctx.view.state, await destinationsFor(interaction.client, game, speaker.principal));
      if (!picked) return { action: 'render' };

      if (silencedThere(await busyWhispering(game.id, speaker.principal.id), picked.channel === game.channel)) {
        await toast.followUp(interaction, S.errors.hydraSilenced, { accent: accent.warning });
        return { action: 'render' };
      }

      const answered = await answeredIn(interaction, ctx.view.state, picked);
      if (answered === 'gone') return { action: 'render' };

      const file = ctx.view.state?.file;
      const said = await speakAs(
        interaction.client,
        game,
        speaker.seat,
        BigInt(interaction.user.id),
        picked.channel,
        { content: ctx.view.state?.text ?? '', files: file ? [file] : [], reply: answered },
        'say',
      );
      await toast.followUp(interaction, said.ok ? S.proxies.saySaid(said.message.url) : S.errors.hydraNotSaid, {
        accent: said.ok ? accent.success : accent.warning,
      });
      return said.ok ? { action: 'destroy' } : { action: 'render' };
    },

    await: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const found = await speakerOf(interaction, ctx.view.entityId);
      if (!found) return { action: 'render' };
      const { game, speaker } = found;
      const picked = chosen(ctx.view.state, await destinationsFor(interaction.client, game, speaker.principal));
      if (!picked) return { action: 'render' };

      const answered = await answeredIn(interaction, ctx.view.state, picked);
      if (answered === 'gone') return { action: 'render' };

      const asked = await setTarget(
        interaction.client,
        game,
        speaker.seat,
        picked.channel,
        answered ? ctx.view.state!.reply : null,
      );
      if (!asked.ok) {
        await toast.followUp(interaction, S.errors.hydraNoDen, { accent: accent.warning });
        return { action: 'render' };
      }
      await repaintDens(interaction.client, game);

      const prompt = `https://discord.com/channels/${game.guild}/${asked.den}/${asked.card}`;
      await toast.followUp(interaction, S.proxies.sayAsked(prompt), { accent: accent.success });
      return { action: 'destroy' };
    },
  },
});
