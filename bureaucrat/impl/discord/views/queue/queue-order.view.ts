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
import { moveTo, swap, toBack, toFront } from './order';

type Mode = null | 'move' | 'swap';

type OrderState = HostedState & { entry: string | null; mode: Mode; page: number };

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
 * A queue's entries put in order by a Moderator or a Manager, the way the
 * seating pane arranges seats: pick one, then move it to another's place,
 * swap the two, or send it to either end. Opened from the queue card, or as
 * what `/queues manage` becomes on its Entry order tab.
 */
export default createView<OrderState>()({
  id: 'qorder',
  idParams: [],
  events: {},
  defaultState: { entry: null, mode: null, page: 0, from: null },
  subscribesTo: { render: [QueueEvents.EntriesChanged], destroy: [QueueEvents.Destroyed] },
  guards: {
    '*': [inGuild],
    'move-to': orders,
    'swap-with': orders,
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
      label: `${place.get(entry.id)}. ${entry.title}`.slice(0, 100),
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
      body.push(text(mode === 'move' ? S.queues.order.moving(picked.title) : S.queues.order.swapping(picked.title)));
      if (targets.length > 0) {
        controls.push(
          selectRow(
            select(
              view.customId(mode === 'move' ? 'move-to' : 'swap-with'),
              mode === 'move' ? 'Move…' : 'Swap…',
            ).addOptions(targets.map(option)),
          ),
        );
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
            button(view.customId('move'), 'Move to…', ButtonStyle.Secondary).setDisabled(entries.length < 2),
            button(view.customId('swap'), 'Swap with…', ButtonStyle.Secondary).setDisabled(entries.length < 2),
            button(view.customId('front'), 'To front', ButtonStyle.Secondary).setDisabled(first),
            button(view.customId('back'), 'To back', ButtonStyle.Secondary).setDisabled(last),
          ),
        );
      }
      if (turn.length > 0) controls.push(buttonRow(...turn));
    }

    return {
      ...v2(linear(...body, separator(), ...controls, separator(), lastRow(view, dismiss.button(view)))),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,
    ...pages.interactions,

    queues: back as InteractionHandler<OrderState>,

    select: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ entry: interaction.values[0] ?? null, mode: null });
      return { action: 'render' };
    },

    move: setMode('move'),
    swap: setMode('swap'),
    cancel: setMode(null),

    'move-to': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      const target = interaction.values[0];
      return arrange(interaction, ctx, (ids, picked) => (target ? moveTo(ids, picked, target) : ids));
    },

    'swap-with': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      const target = interaction.values[0];
      return arrange(interaction, ctx, (ids, picked) => (target ? swap(ids, picked, target) : ids));
    },

    front: (interaction, ctx) => arrange(interaction, ctx, toFront),
    back: (interaction, ctx) => arrange(interaction, ctx, toBack),
  },
});
