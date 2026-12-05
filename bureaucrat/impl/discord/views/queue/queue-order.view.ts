import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { clampPage, pageCount, pageItems, pager } from '../../../../engine/discord/components/pager';
import { text, separator, linear, buttonRow, button, select, selectRow, v2 } from '../../../../engine/discord/elements';
import type { HandlerResult, InteractionHandler, ViewContext } from '../../../../engine/discord/views/types';

import { getQueue } from '../../../../drizzle/queues';
import { listQueueEntries, reorderQueueEntries } from '../../../../drizzle/queue-entries';
import { Permissions } from '../../../acl/permissions';
import { can, inGuild } from '../../guards';
import { queueFromEntity } from '../../guards/queue';
import { S } from '../../../../strings';
import { back, lastRow, type HostedState } from './admin/back';
import { QueueEvents } from './events';
import { displayNames } from './members';
import { moveTo, nudge, toBack, toFront } from './order';

type Mode = null | 'move';

/** `settings`: opened from the queue's settings pane, which it goes back to. */
type OrderState = HostedState & { entry: string | null; mode: Mode; page: number; settings?: boolean };

/** Discord's ceiling on a select's options. */
const PAGE = 25;

const dismiss = dismissButton<OrderState>()({ action: 'dismiss' });

const pages = pager<OrderState>()({ field: 'page' });

const setMode =
  (mode: Mode): InteractionHandler<OrderState> =>
  async (interaction, ctx) => {
    if (!interaction.isMessageComponent()) return;
    await interaction.deferUpdate();
    await ctx.updateState({ mode });
    return { action: 'render' };
  };

/** Rearranges the queue around the picked entry, from the order as it stands now. */
const arrange = async (
  interaction: Parameters<InteractionHandler<OrderState>>[0],
  ctx: ViewContext<OrderState>,
  next: (ids: string[], picked: string) => string[],
): Promise<HandlerResult> => {
  if (!interaction.isMessageComponent()) return;
  await interaction.deferUpdate();

  const queueId = ctx.view.entityId!;
  const ids = (await listQueueEntries(queueId)).map((entry) => entry.id);
  const picked = ctx.view.state?.entry;

  if (picked && ids.includes(picked)) {
    await reorderQueueEntries(queueId, next(ids, picked));
    await ctx.notify(QueueEvents.EntriesChanged);
  }

  await ctx.updateState({ mode: null });
  return { action: 'render' };
};

const orders = [can(Permissions.Queue.ManageEntries, queueFromEntity)];

/**
 * A queue's entries put in order by a Moderator or a Manager: pick one, then
 * bump it up or down a slot, put it in slot N, or send it to either end. Only
 * `QueueEntry.position` changes; no card moves. It is what the queue's
 * settings pane becomes on Reorder Entries, and what `/queues manage`
 * becomes on its Entry order tab.
 */
export default createView<OrderState>()({
  id: 'qorder',
  idParams: [],
  events: {},
  defaultState: { entry: null, mode: null, page: 0, from: null, settings: false },
  subscribesTo: { render: [QueueEvents.EntriesChanged], destroy: [QueueEvents.Destroyed] },
  guards: {
    '*': [inGuild],
    'move-to': orders,
    up: orders,
    down: orders,
    front: orders,
    back: orders,
  },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const queue = await getQueue(view.entityId!);
    if (!queue) return v2(linear(text('Queue not found.')));

    const entries = await listQueueEntries(queue.id);
    const names = await displayNames(
      client,
      queue.guild,
      entries.map((entry) => entry.storyteller),
    );

    const picked = entries.find((entry) => entry.id === view.state?.entry) ?? null;
    const mode: Mode = picked ? (view.state?.mode ?? null) : null;
    const now = Date.now();

    const place = new Map(entries.map((entry, index) => [entry.id, index + 1]));
    const option = (entry: (typeof entries)[number]) => ({
      label: `Slot ${place.get(entry.id)}: ${entry.title}`.slice(0, 100),
      description: (names[String(entry.storyteller)] ?? String(entry.storyteller)).slice(0, 100),
      value: entry.id,
    });

    const list =
      entries.length === 0
        ? S.queues.order.empty
        : entries
            .map((entry, index) => {
              const waits = entry.minimumStartDate && entry.minimumStartDate.getTime() > now;
              const line = `${index + 1}. **${entry.title}** by <@${entry.storyteller}>${
                waits ? S.queues.order.waiting(Math.floor(entry.minimumStartDate!.getTime() / 1000)) : ''
              }`;
              return entry.id === picked?.id ? `${line} ◀` : line;
            })
            .join('\n');

    const body = [text(S.queues.order.heading(queue.name)), text(list)];
    const controls: (ReturnType<typeof buttonRow> | ReturnType<typeof selectRow>)[] = [];

    const total = pageCount(entries.length, PAGE);
    const page = clampPage(pages.held(view), total);
    const shown = pageItems(entries, page, PAGE);
    const turn = total > 1 ? pages.buttons(view, total) : [];

    if (mode && picked) {
      const targets = shown.filter((entry) => entry.id !== picked.id);
      body.push(text(S.queues.order.moving(picked.title)));
      if (targets.length > 0) {
        controls.push(selectRow(select(view.customId('move-to'), S.queues.order.slot).addOptions(targets.map(option))));
      }
      controls.push(buttonRow(...turn, button(view.customId('cancel'), 'Cancel', ButtonStyle.Secondary)));
    } else if (entries.length > 0) {
      controls.push(
        selectRow(
          select(view.customId('select'), S.queues.order.pick).addOptions(
            shown.map((entry) => ({ ...option(entry), default: entry.id === picked?.id })),
          ),
        ),
      );
      if (picked) {
        const first = entries[0]?.id === picked.id;
        const last = entries.at(-1)?.id === picked.id;
        controls.push(
          buttonRow(
            button(view.customId('up'), 'Up', ButtonStyle.Secondary).setDisabled(first),
            button(view.customId('down'), 'Down', ButtonStyle.Secondary).setDisabled(last),
            button(view.customId('move'), 'To slot…', ButtonStyle.Secondary).setDisabled(entries.length < 2),
            button(view.customId('front'), 'To front', ButtonStyle.Secondary).setDisabled(first),
            button(view.customId('back'), 'To back', ButtonStyle.Secondary).setDisabled(last),
          ),
        );
      }
      if (turn.length > 0) controls.push(buttonRow(...turn));
    }

    const settings = view.state?.settings
      ? [button(view.customId('settings'), S.queues.order.settings, ButtonStyle.Secondary)]
      : [];

    return {
      ...v2(linear(...body, separator(), ...controls, separator(), lastRow(view, dismiss.button(view), ...settings))),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,
    ...pages.interactions,

    queues: back as InteractionHandler<OrderState>,

    // Back to the settings pane it was opened from, still under `/queues manage` if that is where it began.
    settings: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const queue = ctx.view.entityId!;
      await ctx.become('queuemanage', { entityId: queue, ids: { queue }, state: { from: ctx.view.state?.from } });
    },

    select: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ entry: interaction.values[0] ?? null, mode: null });
      return { action: 'render' };
    },

    move: setMode('move'),
    cancel: setMode(null),

    'move-to': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      const target = interaction.values[0];
      return arrange(interaction, ctx, (ids, picked) => (target ? moveTo(ids, picked, target) : ids));
    },

    up: (interaction, ctx) => arrange(interaction, ctx, (ids, picked) => nudge(ids, picked, -1)),
    down: (interaction, ctx) => arrange(interaction, ctx, (ids, picked) => nudge(ids, picked, 1)),
    front: (interaction, ctx) => arrange(interaction, ctx, toFront),
    back: (interaction, ctx) => arrange(interaction, ctx, toBack),
  },
});
