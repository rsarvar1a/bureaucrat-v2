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
import { destinationsFor } from '../../../games/hydra/speak';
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
 * Write…: what to say, a message it answers and a file, in one form, so a
 * head composes without the channel showing them typing. A webhook cannot
 * reply, so the hydra's message opens with a quote of the one named; a link
 * also moves the pane to where that message is. The words are kept even when
 * the message named cannot be found.
 */
const writing = modal<SayState>()({
  action: 'write',
  title: S.proxies.sayWriteTitle,
  fields: {
    content: field.paragraph(S.proxies.sayWriteContent, { required: false, maxLength: 2000 }),
    reply: field.short(S.proxies.sayReplyField, { required: false, maxLength: 200 }),
    file: field.file(S.proxies.sayWriteFile, { required: false, maxFiles: 1 }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();
    const [upload] = values['file'] ?? [];
    await ctx.updateState({
      text: values['content']?.trim() || null,
      // A form cannot be opened with a file in it: one given before stays unless another is.
      file: upload ? { attachment: upload.url, name: upload.name } : (ctx.view.state?.file ?? null),
      reply: null,
    });

    const given = values['reply']?.trim() ?? '';
    if (given === '') return { action: 'render' };
    const target = replyTarget(given);
    const found = await speakerOf(interaction, ctx.view.entityId);
    if (!target || !found) {
      await toast.followUp(interaction, S.errors.hydraReplyNotMessage, { accent: accent.warning });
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
 * one of the seat's whispers. The words come from `/say text:` or the
 * Write… form, and Send says them there.
 */
export default createView<SayState>()({
  id: 'ghydrasay',
  idParams: [],
  events: {},
  defaultState: { kind: 'town', channel: null, text: null, file: null, reply: null },
  subscribesTo: { destroy: [GameEvents.Ended] },
  guards: { '*': [inGuild], send: [speaks], write: [speaks], 'write-submit': [speaks] },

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
            : S.proxies.sayWriteNote,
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
          button(view.customId('send'), S.proxies.saySend, ButtonStyle.Primary).setDisabled(!picked || !given),
          button(
            view.customId('write'),
            given ? S.proxies.sayWriteEdit : S.proxies.sayWrite,
            given ? ButtonStyle.Secondary : ButtonStyle.Primary,
          ),
          dismiss.button(view),
        ),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,
    ...writing.interactions,

    write: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const { state } = ctx.view;
      const found = state?.reply ? await speakerOf(interaction, ctx.view.entityId) : null;
      const picked = found
        ? chosen(state, await destinationsFor(interaction.client, found.game, found.speaker.principal))
        : null;
      await writing.show(interaction, ctx, {
        values: {
          content: state?.text ?? '',
          reply: picked ? messageUrl(found!.game.guild, picked.channel, state!.reply!) : '',
        },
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

      if (silencedThere(await busyWhispering(game.id, speaker.principal.id), picked.kind === 'town')) {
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
      const refusal = !said.ok && said.reason === 'capped' ? S.errors.capped : S.errors.hydraNotSaid;
      await toast.followUp(interaction, said.ok ? S.proxies.saySaid(said.message.url) : refusal, {
        accent: said.ok ? accent.success : accent.warning,
      });
      return said.ok ? { action: 'destroy' } : { action: 'render' };
    },
  },
});
