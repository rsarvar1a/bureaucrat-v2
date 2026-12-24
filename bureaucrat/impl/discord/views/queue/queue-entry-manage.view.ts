import { ButtonStyle } from 'discord.js';

import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { confirmButton, type ConfirmState } from '../../../../engine/discord/components/confirm';
import { modal, field } from '../../../../engine/discord/components/modal';
import { tabs } from '../../../../engine/discord/components/tabs';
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
} from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { fetchUpload } from '../../../../engine/discord/uploads';

import { getQueue, listQueuesByGuild } from '../../../../drizzle/queues';
import { getQueueEntry, listQueueEntries, bumpEntry, updateQueueEntry } from '../../../../drizzle/queue-entries';
import { listSignups, updateSignup } from '../../../../drizzle/queue-entry-signups';
import {
  countScriptPages,
  deleteEntryScript,
  getEntryScriptSummary,
  replaceScriptPages,
  upsertEntryScript,
} from '../../../../drizzle/scripts';
import { isPdfUpload } from '../../games/script/paging';
import { renderAllPages } from '../../games/script/pdf';
import { PDF_LIMIT, PDF_LIMIT_LABEL, refusal } from '../../games/script/upload';
import { S } from '../../../../strings';
import { tryDeleteReply } from '../../../../engine/discord/reply';
import type { InteractionHandler } from '../../../../engine/discord/views/types';
import { inGuild } from '../../guards';
import { canManageEntry, canModerateEntry } from '../../guards/queue';
import { inSameGuild } from '../../guards/scope';
import { offerVacancy } from '../../games/vacancy';
import { moveEntryToQueue } from './cards';
import { QueueEntryEvents, QueueEvents, queueEvents } from './events';
import { displayNames } from './members';
import { pdfButtons, renderDetails, signupModeRow } from './manage/details';
import { NO_PRESET, renderPreset, type PresetState } from './manage/preset';
import { isGroup, isPreset, onlyPreset } from '../../games/presets';
import { filtered, renderSignups, type Role, type SignupsState } from './manage/signups';
import { TABS, type ManageTab } from './manage/tabs';
import { isSignupMode } from './signup-mode';
import { renameEntryThread } from './thread';
import { listViews } from '../../../../engine/discord/views/query';

type ManageState = ConfirmState<'delete'> &
  SignupsState &
  PresetState & {
    tab: ManageTab;
    /** The Details tab is asking which queue the entry should move to. */
    moving?: boolean;
  };

const dismiss = dismissButton<ManageState>()({ action: 'dismiss' });

const strip = tabs<ManageState>()({ field: 'tab', tabs: TABS, fallback: 'details' });

const editModal = modal<ManageState>()({
  action: 'edit',
  title: 'Edit Entry',
  fields: {
    title: field.short('Title', { maxLength: 100 }),
    description: field.paragraph('Description', { maxLength: 1000 }),
    minimumStartDate: field.short('Minimum Start Date (YYYY-MM-DD)', { required: false }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();

    const entryId = ctx.view.entityId!;
    const dateStr = values['minimumStartDate'];

    await updateQueueEntry(entryId, {
      title: values['title']!,
      description: values['description']!,
      minimumStartDate: dateStr ? new Date(dateStr) : null,
    });

    await ctx.notify(QueueEvents.EntriesChanged, QueueEntryEvents.SignupsChanged);

    // A channel queue's entry has a thread named for it.
    for (const card of await listViews({ route: 'qentry', entityId: entryId, visibility: 'public' })) {
      await renameEntryThread(interaction.client, card, values['title']!);
    }

    return { action: 'render' };
  },
});

// The same intake as the game's Script window: fetched, rasterised once, kept
// on a Script row owned by the entry until the entry is claimed.
const pdfModal = modal<ManageState>()({
  action: 'pdf',
  title: 'Upload the script PDF',
  fields: { file: field.file('Script PDF', { accept: ['application/pdf'], maxFiles: 1 }) },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();

    const upload = values['file'][0];
    if (!upload || !isPdfUpload(upload)) {
      await toast.followUp(interaction, S.errors.uploadWrongType('PDF'), { accent: accent.warning });
      return;
    }

    const fetched = await fetchUpload(upload, { maxBytes: PDF_LIMIT });
    if (!fetched.ok) {
      await toast.followUp(interaction, refusal(fetched, 'PDF', PDF_LIMIT_LABEL), { accent: accent.warning });
      return;
    }

    const pages = renderAllPages(fetched.bytes) ?? [];
    const row = await upsertEntryScript(ctx.view.entityId!, { pdf: fetched.bytes, pdfName: upload.name });
    await replaceScriptPages(row.id, pages);
    await ctx.notify(QueueEntryEvents.SignupsChanged);

    if (pages.length === 0) {
      await toast.followUp(interaction, S.errors.pdfNoPages, { accent: accent.warning });
    }

    return { action: 'render' };
  },
});

const del = confirmButton<ManageState>()({
  action: 'delete',
  label: 'Delete',
  onConfirm: async (ctx, interaction) => {
    await ctx.notifyAll(QueueEvents.EntriesChanged, QueueEntryEvents.Destroyed);
    await tryDeleteReply(interaction);
  },
});

const decide = (accepted: boolean | null) =>
  (async (interaction, ctx) => {
    if (!interaction.isMessageComponent()) return;
    await interaction.deferUpdate();

    const signupId = ctx.view.state.selectedSignupId;
    if (!signupId) return { action: 'render' };

    await updateSignup(signupId, { accepted });

    await ctx.notify(QueueEntryEvents.SignupsChanged);

    return { action: 'render' };
  }) satisfies InteractionHandler<ManageState>;

const manages = [canManageEntry];
const moderates = [canModerateEntry];

export default createView<ManageState>()({
  id: 'qmanage',
  idParams: [],
  events: {},
  defaultState: { tab: 'details', selectedSignupId: null, roleFilter: [] },
  subscribesTo: {
    render: [QueueEntryEvents.SignupsChanged],
    destroy: [QueueEvents.Destroyed, QueueEntryEvents.Destroyed],
  },
  guards: {
    '*': [inGuild],
    edit: manages,
    'edit-submit': manages,
    mode: manages,
    'preset-group': manages,
    preset: manages,
    bump: manages,
    move: moderates,
    'move-to': moderates,
    pdf: manages,
    'pdf-submit': manages,
    'pdf-remove': manages,
    delete: manages,
    'delete-confirm': manages,
    filter: manages,
    select: manages,
    accept: manages,
    decline: manages,
    reset: manages,
  },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const entry = await getQueueEntry(view.entityId!);
    if (!entry) return v2(linear(text('Entry not found.')));

    const tab = strip.active(view);

    if (tab === 'signups') {
      const signups = await listSignups(entry.id);
      const queue = await getQueue(entry.queue);
      const names = queue
        ? await displayNames(
            client,
            queue.guild,
            signups.map((s) => s.member),
          )
        : {};

      const { body, controls, selected } = renderSignups(view, entry.title, signups, names);

      const decisions = selected
        ? [
            buttonRow(
              button(view.customId('accept'), 'Accept', ButtonStyle.Success),
              button(view.customId('decline'), 'Decline', ButtonStyle.Danger),
              button(view.customId('reset'), 'Pending', ButtonStyle.Secondary),
            ),
          ]
        : [];

      return v2(
        linear(strip.row(view), separator(), ...body, ...controls, ...decisions, separator(), dismiss.row(view)),
      );
    }

    if (tab === 'preset') {
      return v2(linear(strip.row(view), separator(), ...renderPreset(view, entry), separator(), dismiss.row(view)));
    }

    if (tab === 'delete') {
      return v2(
        linear(
          strip.row(view),
          separator(),
          text('### Delete'),
          text(`Deleting **${entry.title}** removes it from the queue along with every signup. This cannot be undone.`),
          separator(),
          del.isConfirming(view) ? del.confirmRow(view) : del.row(view),
          separator(),
          dismiss.row(view),
        ),
      );
    }

    if (view.state?.moving) {
      const here = await getQueue(entry.queue);
      const others = here ? (await listQueuesByGuild(here.guild)).filter((queue) => queue.id !== here.id) : [];

      return v2(
        linear(
          strip.row(view),
          separator(),
          text(`### Manage Entry: ${entry.title}`),
          text(others.length > 0 ? S.queues.moveToQueue.prompt(entry.title) : S.queues.moveToQueue.nowhere),
          separator(),
          ...(others.length > 0
            ? [
                selectRow(
                  select(view.customId('move-to'), S.queues.moveToQueue.pick).addOptions(
                    others.slice(0, 25).map((queue) => ({
                      label: queue.name.slice(0, 100),
                      ...(queue.description ? { description: queue.description.slice(0, 100) } : {}),
                      value: queue.id,
                    })),
                  ),
                ),
              ]
            : []),
          buttonRow(button(view.customId('move-cancel'), 'Cancel', ButtonStyle.Secondary)),
          separator(),
          dismiss.row(view),
        ),
      );
    }

    const [entries, script] = await Promise.all([listQueueEntries(entry.queue), getEntryScriptSummary(entry.id)]);
    const isLast = entries[entries.length - 1]?.id === entry.id;
    const pages = script?.hasPdf ? await countScriptPages(script.id) : 0;

    return v2(
      linear(
        strip.row(view),
        separator(),
        ...renderDetails(entry, script, pages),
        signupModeRow(view, entry),
        buttonRow(
          button(view.customId('edit'), 'Edit', ButtonStyle.Primary),
          button(view.customId('bump'), 'Bump', ButtonStyle.Secondary).setDisabled(isLast),
          ...pdfButtons(view, script),
          button(view.customId('move'), S.queues.moveToQueue.button, ButtonStyle.Secondary),
        ),
        separator(),
        dismiss.row(view),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,
    ...strip.interactions,
    ...del.interactions,
    ...editModal.interactions,
    ...pdfModal.interactions,

    edit: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;

      const entry = await getQueueEntry(ctx.view.entityId!);
      if (!entry) return;

      await editModal.show(interaction, ctx, {
        values: {
          title: entry.title,
          description: entry.description,
          minimumStartDate: entry.minimumStartDate ? entry.minimumStartDate.toISOString().split('T')[0]! : '',
        },
      });
    },

    mode: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const chosen = interaction.values[0];
      if (!chosen || !isSignupMode(chosen)) return { action: 'render' };

      await updateQueueEntry(ctx.view.entityId!, { signups: chosen });

      await ctx.notify(QueueEntryEvents.SignupsChanged);

      return { action: 'render' };
    },

    // A kind of one preset is that preset; any other waits for the second dropdown, the entry keeping what it had.
    'preset-group': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const chosen = interaction.values[0];
      if (chosen !== NO_PRESET && !isGroup(chosen)) return { action: 'render' };

      const only = chosen === NO_PRESET ? null : onlyPreset(chosen);
      await ctx.updateState({ presetGroup: chosen === NO_PRESET ? null : chosen });
      if (chosen === NO_PRESET || only) {
        await updateQueueEntry(ctx.view.entityId!, { preset: only });
        await ctx.notify(QueueEntryEvents.SignupsChanged);
      }

      return { action: 'render' };
    },

    preset: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const chosen = interaction.values[0];
      if (!isPreset(chosen)) return { action: 'render' };

      await updateQueueEntry(ctx.view.entityId!, { preset: chosen });
      await ctx.notify(QueueEntryEvents.SignupsChanged);

      return { action: 'render' };
    },

    pdf: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await pdfModal.show(interaction, ctx);
    },

    'pdf-remove': async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      await deleteEntryScript(ctx.view.entityId!);
      await ctx.notify(QueueEntryEvents.SignupsChanged);

      return { action: 'render' };
    },

    bump: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      await bumpEntry(ctx.view.entityId!);

      await ctx.notify(QueueEvents.EntriesChanged);

      return { action: 'render' };
    },

    // Which queue an entry waits in is a Moderator's or a Manager's to change, not its Storyteller's.
    move: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ moving: true });
      return { action: 'render' };
    },

    'move-cancel': async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ moving: false });
      return { action: 'render' };
    },

    'move-to': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ moving: false });

      const entry = await getQueueEntry(ctx.view.entityId!);
      const target = interaction.values[0] ? await getQueue(interaction.values[0]) : undefined;
      if (!entry || !target || target.id === entry.queue || !inSameGuild(target.guild, interaction.guildId)) {
        return { action: 'render' };
      }

      const result = await moveEntryToQueue(interaction.client, entry, target);
      if (!result.ok) {
        await toast.followUp(interaction, S.errors.queueHasNoCard(target.name), { accent: accent.warning });
        return { action: 'render' };
      }

      // Concrete labels: by now this pane answers to the queue it moved to.
      await ctx.notifyAll(queueEvents(entry.queue).EntriesChanged, queueEvents(target.id).EntriesChanged);

      // The slot it had been offered goes to whoever is next where it left.
      if (result.offerWithdrawn) await offerVacancy(ctx.spawnView, { interaction }, entry.queue);

      await toast.followUp(interaction, S.queues.moveToQueue.moved(entry.title, target.name), {
        accent: accent.success,
      });

      return { action: 'render' };
    },

    filter: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const roleFilter = interaction.values as Role[];
      const state = ctx.view.state;

      let selectedSignupId = state.selectedSignupId;
      if (selectedSignupId) {
        const shown = filtered(await listSignups(ctx.view.entityId!), roleFilter);
        if (!shown.some((s) => s.id === selectedSignupId)) selectedSignupId = null;
      }

      await ctx.updateState({ roleFilter, selectedSignupId });

      return { action: 'render' };
    },

    select: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      await ctx.updateState({ selectedSignupId: interaction.values[0]! });

      return { action: 'render' };
    },

    accept: decide(true),
    decline: decide(false),
    reset: decide(null),
  },
});
