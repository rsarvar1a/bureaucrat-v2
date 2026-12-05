import { createView } from '../../../../engine/discord/views/create-view';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { tabs } from '../../../../engine/discord/components/tabs';
import { text, separator, linear, select, selectRow, v2 } from '../../../../engine/discord/elements';
import type { InteractionHandler, ViewGuard } from '../../../../engine/discord/views/types';

import { getQueue, listQueuesByGuild } from '../../../../drizzle/queues';
import { Permissions } from '../../../acl/permissions';
import { can, inGuild, type Locator } from '../../guards';
import { inSameGuild } from '../../guards/scope';
import { S } from '../../../../strings';
import { TABS, type AdminTab } from './admin/tabs';

type AdminState = { tab: AdminTab };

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

/**
 * `/queues manage`: a Manager's way round every queue of the server without
 * going to each card. Each tab picks a queue and the pane becomes that
 * queue's own: its settings (`queuemanage`) or the order of its entries
 * (`qorder`).
 */
export default createView<AdminState>()({
  id: 'qadmin',
  idParams: [],
  events: {},
  defaultState: { tab: 'settings' },
  subscribesTo: {},
  guards: {
    '*': [inGuild],
    'open-settings': manages,
    'open-entries': manages,
  },

  render: async (view) => {
    const queues = await listQueuesByGuild(BigInt(view.entityId!));
    const entries = strip.active(view) === 'entries';
    const words = entries ? S.queues.adminEntries : S.queues.adminSettings;

    const body =
      queues.length === 0
        ? [text(words.heading), text(S.queues.noQueues)]
        : [
            text(words.heading),
            text(words.hint),
            separator(),
            selectRow(
              select(view.customId(entries ? 'open-entries' : 'open-settings'), words.pick).addOptions(
                queues.slice(0, 25).map((queue) => ({
                  label: queue.name.slice(0, 100),
                  ...(queue.description ? { description: queue.description.slice(0, 100) } : {}),
                  value: queue.id,
                })),
              ),
            ),
          ];

    return v2(linear(strip.row(view), separator(), ...body, separator(), dismiss.row(view)));
  },

  interactions: {
    ...dismiss.interactions,
    ...strip.interactions,

    'open-settings': open('queuemanage', 'settings'),
    'open-entries': open('qorder', 'entries'),
  },
});
