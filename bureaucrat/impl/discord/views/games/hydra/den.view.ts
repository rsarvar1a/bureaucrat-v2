import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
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
import { getParticipant } from '../../../../../drizzle/participants';
import { getSeat } from '../../../../../drizzle/seating';
import { inGuild } from '../../../guards';
import { hydraOf, replyIn } from '../../../games/hydra/relay';
import { replyTarget, type DestinationKind } from '../../../games/hydra/relay-rule';
import { HYDRA } from '../../../games/hydra/rules';
import { destinationsFor, setTarget, targetOf } from '../../../games/hydra/speak';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

/** `kind` is a kind picked whose thread is not yet: until then the hydra speaks where it did. */
type DenState = { seat: string; kind: DestinationKind | null };

const KINDS: DestinationKind[] = ['town', 'public', 'whisper'];

/** The card's own hydra: its heads, and nobody else who can read the thread. */
const head: ViewGuard = async (interaction, ctx) => {
  const speaker = ctx.view.entityId ? await hydraOf(ctx.view.entityId, BigInt(interaction.user.id)) : null;
  return speaker?.seat.id === (ctx.view.state as DenState | null)?.seat ? true : S.errors.notMaskedHead;
};

const messageUrl = (guild: bigint, channel: bigint, message: bigint | string): string =>
  `https://discord.com/channels/${guild}/${channel}/${message}`;

/** The card's game and seat, the seat's lead, and where the hydra may speak now. */
const load = async (interaction: ViewInteraction, gameId: string | null, state: DenState | null) => {
  const [game, seat] = await Promise.all([gameId ? getGame(gameId) : undefined, getSeat(state?.seat ?? '')]);
  const lead = seat?.player ? await getParticipant(seat.player) : undefined;
  if (!game || !seat || !lead) return null;
  return { game, seat, destinations: await destinationsFor(interaction.client, game, lead) };
};

/**
 * Reply to…: a webhook cannot reply, so a head names the message and the
 * hydra's next one opens with a quote of it. A link also moves the card to
 * where that message is; left empty, nothing is answered.
 */
const answering = modal<DenState>()({
  action: 'reply',
  title: S.proxies.sayReplyTitle,
  fields: { message: field.short(S.proxies.sayReplyField, { required: false, maxLength: 200 }) },
  async onSubmit(values, interaction, ctx) {
    const given = values['message']?.trim() ?? '';
    const named = given === '' ? null : replyTarget(given);
    const found = await load(interaction, ctx.view.entityId, ctx.view.state);
    if ((given !== '' && !named) || !found) {
      await toast.ephemeral(interaction, S.errors.hydraReplyNotMessage, { accent: accent.warning });
      return;
    }
    await interaction.deferUpdate();

    const { game, seat, destinations } = found;
    const current = (await targetOf(seat.id))?.destination ?? game.channel;
    const where = destinations.find((d) => String(d.channel) === (named?.channel ?? String(current)));
    if (!where || (named && !(await replyIn(interaction.client, where.channel, named.message)))) {
      await toast.followUp(interaction, S.errors.hydraReplyNotFound, { accent: accent.warning });
      return { action: 'render' };
    }
    await setTarget(interaction.client, game, seat, where.channel, named?.message ?? null);
    await ctx.updateState({ kind: null });
    return { action: 'render' };
  },
});

/**
 * Pinned in a conjoined hydra's den (`ensureDenCards`): how its heads speak
 * as the hydra. The card says where, and **a reply to the card** is said
 * there and then deleted (`hydra/listen.ts`). The selects and Reply to…
 * change the target for every head: the card is the hydra's, not a member's.
 */
export default createView<DenState>()({
  id: 'ghydraden',
  idParams: [],
  events: {},
  defaultState: { seat: '', kind: null },
  subscribesTo: { detach: [GameEvents.Ended] },
  guards: { '*': [inGuild], kind: [head], thread: [head], reply: [head], 'reply-submit': [head] },

  render: async (view, _db, client) => {
    const [game, seat] = await Promise.all([getGame(view.entityId!), getSeat(view.state?.seat ?? '')]);
    const lead = seat?.player ? await getParticipant(seat.player) : undefined;
    if (!game || !seat || !lead) return v2(linear(text(S.errors.notHere)).setAccentColor(accent.neutral));

    const [destinations, target] = await Promise.all([destinationsFor(client, game, lead), targetOf(seat.id)]);
    // A whisper that has closed is no longer somewhere to speak: the card then asks for another.
    const current = destinations.find((d) => d.channel === target?.destination) ?? null;
    const kind = view.state?.kind ?? current?.kind ?? 'town';
    const ofKind = destinations.filter((d) => d.kind === kind);

    return {
      ...v2(
        linear(
          text(S.proxies.denCard()),
          text(
            [
              current
                ? S.proxies.mouthpiecePrompt(seat.nickname ?? HYDRA, `<#${current.channel}>`)
                : S.proxies.denNoTarget,
              ...(current && target?.replyTo
                ? [S.proxies.mouthpieceReplying(messageUrl(game.guild, current.channel, target.replyTo))]
                : []),
            ].join('\n'),
          ),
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
          ...(kind === 'town' || ofKind.length === 0
            ? []
            : [
                selectRow(
                  select(view.customId('thread'), S.proxies.sayThreadPlaceholder[kind]).addOptions(
                    ofKind.slice(0, 25).map((d) => ({
                      label: d.label.slice(0, 100) || '—',
                      value: String(d.channel),
                      default: d.channel === current?.channel,
                    })),
                  ),
                ),
              ]),
          buttonRow(
            button(
              view.customId('reply'),
              target?.replyTo ? S.proxies.sayReplyChange : S.proxies.sayReply,
              ButtonStyle.Secondary,
            ).setDisabled(!current),
          ),
        ),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...answering.interactions,

    // The town square is one place, so picking it is picking where; the other kinds wait for their thread.
    kind: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const kind = KINDS.find((k) => k === interaction.values[0]) ?? 'town';
      const found = kind === 'town' ? await load(interaction, ctx.view.entityId, ctx.view.state) : null;
      if (found) await setTarget(interaction.client, found.game, found.seat, found.game.channel);
      await ctx.updateState({ kind: kind === 'town' ? null : kind });
      return { action: 'render' };
    },

    thread: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const found = await load(interaction, ctx.view.entityId, ctx.view.state);
      // Read again: a whisper may have closed since the card was drawn.
      const picked = found?.destinations.find((d) => String(d.channel) === interaction.values[0]);
      if (found && picked) await setTarget(interaction.client, found.game, found.seat, picked.channel);
      await ctx.updateState({ kind: null });
      return { action: 'render' };
    },

    reply: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const game = await getGame(ctx.view.entityId!);
      const target = await targetOf(ctx.view.state?.seat ?? '');
      await answering.show(interaction, ctx, {
        values: {
          message: game && target?.replyTo ? messageUrl(game.guild, target.destination, target.replyTo) : '',
        },
      });
    },
  },
});
