import { createView } from '../../../../engine/discord/views/create-view';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { tabs } from '../../../../engine/discord/components/tabs';
import { accent, text, separator, linear, select, selectRow, v2 } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import type { HandlerResult, InteractionHandler, ViewContext, ViewGuard } from '../../../../engine/discord/views/types';

import { getQueue, listQueuesByGuild } from '../../../../drizzle/queues';
import { Permissions } from '../../../acl/permissions';
import { can, inGuild, type Locator } from '../../guards';
import { inSameGuild } from '../../guards/scope';
import { S } from '../../../../strings';
import { cardsScene, renderCards, type CardsState } from './admin/cards';
import { TABS, type AdminTab } from './admin/tabs';
import { reorderQueueCards } from './cards';
import { moveTo, swap } from './order';

type AdminState = CardsState & { tab: AdminTab };

const dismiss = dismissButton<AdminState>()({ action: 'dismiss' });

const strip = tabs<AdminState>()({ field: 'tab', tabs: TABS, fallback: 'settings' });

/** The pane is the guild's own: its entity is the guild id, checked against where it is pressed. */
const guildFromEntity: Locator = (ctx) =>
  ctx.view.entityId ? { domain: 'guild', id: ctx.view.entityId, guild: BigInt(ctx.view.entityId) } : null;

const manages: ViewGuard[] = [can(Permissions.Server.Manage, guildFromEntity)];

/**
 * A queue picked on a tab: the pane becomes that queue's own view on the same
 * message, which carries the way back. `${queue}` is named for it, as a
 * parent panel would have, so its subscriptions resolve.
 */
const open =
  (route: 'queuemanage' | 'qorder', from: AdminTab): InteractionHandler<AdminState> =>
  async (interaction, ctx) => {
    if (!interaction.isStringSelectMenu()) return;

    const queue = interaction.values[0] ? await getQueue(interaction.values[0]) : undefined;
    if (!queue || !inSameGuild(queue.guild, interaction.guildId)) return { action: 'render' };

    await ctx.become(route, { entityId: queue.id, ids: { queue: queue.id }, state: { from } });
  };

const setMode =
  (mode: CardsState['mode']): InteractionHandler<AdminState> =>
  async (interaction, ctx) => {
    if (!interaction.isMessageComponent()) return;
    await interaction.deferUpdate();
    await ctx.updateState({ mode });
    return { action: 'render' };
  };

// A channel queue's card is pinned in a channel of its own: there is nothing to order it among.
const orderable = async (guild: bigint) => (await listQueuesByGuild(guild)).filter((queue) => queue.mode === 'threads');

const scene = async (ctx: ViewContext<AdminState>) =>
  cardsScene(await orderable(BigInt(ctx.view.entityId!)), ctx.view.state, ctx.view.channel);

/** Redrafts the card order around the picked card; nothing is moved until Apply. */
const draft = async (
  interaction: Parameters<InteractionHandler<AdminState>>[0],
  ctx: ViewContext<AdminState>,
  next: (ids: string[], picked: string, target: string) => string[],
): Promise<HandlerResult> => {
  if (!interaction.isStringSelectMenu()) return;
  await interaction.deferUpdate();

  const { channel, draft: current } = await scene(ctx);
  const picked = ctx.view.state?.card;
  const target = interaction.values[0];

  await ctx.updateState(
    picked && target ? { channel, order: next(current, picked, target), mode: null } : { mode: null },
  );
  return { action: 'render' };
};

/**
 * `/queues manage`: a Manager's way round every queue of the server without
 * going to each card. Settings and Entry order pick a queue and become its
 * pane (`queuemanage`, `qorder`); Card order arranges the queue cards of a
 * channel (`cards.ts`).
 */
export default createView<AdminState>()({
  id: 'qadmin',
  idParams: [],
  events: {},
  defaultState: { tab: 'settings', channel: null, order: null, card: null, mode: null },
  subscribesTo: {},
  guards: {
    '*': [inGuild],
    'open-settings': manages,
    'open-entries': manages,
    apply: manages,
  },

  render: async (view, _db, client) => {
    const queues = await listQueuesByGuild(BigInt(view.entityId!));
    const tab = strip.active(view);

    const picker = (
      action: 'open-settings' | 'open-entries',
      words: { heading: string; hint: string; pick: string },
    ) =>
      queues.length === 0
        ? [text(words.heading), text(S.queues.noQueues)]
        : [
            text(words.heading),
            text(words.hint),
            separator(),
            selectRow(
              select(view.customId(action), words.pick).addOptions(
                queues.slice(0, 25).map((queue) => ({
                  label: queue.name.slice(0, 100),
                  ...(queue.description ? { description: queue.description.slice(0, 100) } : {}),
                  value: queue.id,
                })),
              ),
            ),
          ];

    const cards =
      tab === 'cards'
        ? renderCards(
            view,
            queues.filter((queue) => queue.mode === 'threads'),
            client,
          )
        : null;
    const body = cards
      ? [...cards.body, ...(cards.controls.length > 0 ? [separator(), ...cards.controls] : [])]
      : tab === 'entries'
        ? picker('open-entries', S.queues.adminEntries)
        : picker('open-settings', S.queues.adminSettings);

    return v2(linear(strip.row(view), separator(), ...body, separator(), dismiss.row(view)));
  },

  interactions: {
    ...dismiss.interactions,
    ...strip.interactions,

    'open-settings': open('queuemanage', 'settings'),
    'open-entries': open('qorder', 'entries'),

    channel: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ channel: interaction.values[0] ?? null, order: null, card: null, mode: null });
      return { action: 'render' };
    },

    select: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ card: interaction.values[0] ?? null, mode: null });
      return { action: 'render' };
    },

    move: setMode('move'),
    swap: setMode('swap'),
    cancel: setMode(null),

    'move-to': (interaction, ctx) => draft(interaction, ctx, moveTo),
    'swap-with': (interaction, ctx) => draft(interaction, ctx, swap),

    reset: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ order: null, mode: null });
      return { action: 'render' };
    },

    apply: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const { channel, draft: order, changed } = await scene(ctx);
      if (!channel || !changed) return { action: 'render' };

      const result = await reorderQueueCards(interaction.client, BigInt(channel), order);
      await ctx.updateState({ channel, order: null, card: null, mode: null });

      await toast.followUp(interaction, result.ok ? S.queues.cards.applied(result.moved) : S.errors.cardsChanged, {
        accent: result.ok ? accent.success : accent.warning,
      });

      return { action: 'render' };
    },
  },
});
