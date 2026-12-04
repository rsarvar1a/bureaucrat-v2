import { ButtonStyle, MessageFlags } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { destroyView, deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { modal, field } from '../../../../engine/discord/components/modal';
import { text, separator, linear, buttonRow, selectRow, select, button, v2 } from '../../../../engine/discord/elements';

import { getQueueEntry } from '../../../../drizzle/queue-entries';
import { getQueue } from '../../../../drizzle/queues';
import { actorOf, mayJoinAs } from '../../access';
import { inGuild } from '../../guards';
import type { ViewInteraction } from '../../../../engine/discord/views/types';
import {
  insertSignup,
  updateSignup,
  deleteSignup,
  getSignupByMemberAndEntry,
  listSignups,
} from '../../../../drizzle/queue-entry-signups';
import { backpackRefusal } from '../../games/backpack-rule';
import { displayNames } from './members';
import { tryDeleteReply } from '../../../../engine/discord/reply';
import { QueueEvents, QueueEntryEvents } from './events';
import { acceptsSignups, initialAcceptance } from './signup-mode';
import { S } from '../../../../strings';

type SignupState = {
  mode: 'new' | 'existing';
  signupId: string | null;
  /** The entry, kept for the render: a view row has no ancestry to read it from. */
  entry?: string;
  selectedRole?: 'Player' | 'Storyteller' | 'Kibitzer' | 'Backpacker';
  /** Whom a Backpacker picked: the member id of one of the entry's Player signups. */
  host?: string;
};

const dismiss = dismissButton<SignupState>()({ action: 'dismiss' });

type JoinRole = NonNullable<SignupState['selectedRole']>;

/** Why the presser may not sign up for this entry as `role` (the server's and the queue's roles), or null. */
const refusal = async (interaction: ViewInteraction, entryId: string, role: JoinRole): Promise<string | null> => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;
  const entry = await getQueueEntry(entryId);
  const queue = entry ? await getQueue(entry.queue) : undefined;
  if (!queue || queue.guild !== BigInt(interaction.guildId!)) return S.errors.notHere;
  const verdict = await mayJoinAs(queue.guild, actor, queue, role);
  return verdict.ok ? null : verdict.reason;
};

const messageModal = modal<SignupState>()({
  action: 'message',
  title: 'Sign Up',
  fields: {
    message: field.paragraph('Message (optional)', { required: false, maxLength: 500 }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();

    const state = ctx.view.state!;
    const entryId = ctx.ids['qentry']!;
    const message = values['message'] || undefined;
    const entry = await getQueueEntry(entryId);
    if (!entry) return;

    // Checked again here: the roles may have changed while the modal was open.
    const refused = await refusal(interaction, entryId, state.selectedRole!);
    if (refused) {
      await interaction.followUp({ content: refused, flags: [MessageFlags.Ephemeral] });
      return;
    }

    // The mode may have closed while this pane was open.
    if (!acceptsSignups(entry.signups)) {
      await interaction.followUp({ content: S.errors.signupsClosed, flags: [MessageFlags.Ephemeral] });
      await destroyView(ctx.view.id);
      await tryDeleteReply(interaction);
      return;
    }

    const accepted = initialAcceptance(entry.signups, state.selectedRole!);
    const member = BigInt(interaction.user.id);

    let follows: bigint | null = null;
    if (state.selectedRole === 'Backpacker') {
      follows = state.host ? BigInt(state.host) : null;
      const host = follows !== null ? await getSignupByMemberAndEntry(follows, entryId) : undefined;
      const refused = backpackRefusal(member, follows, host && host.accepted !== false ? host.role : null);
      if (refused) {
        await interaction.followUp({
          content: refused === 'self' ? S.proxies.backpackSelf : S.proxies.backpackNoHost,
          flags: [MessageFlags.Ephemeral],
        });
        return;
      }
    }

    await insertSignup({ member, entry: entryId, role: state.selectedRole!, message, accepted, follows });

    await ctx.notify(QueueEntryEvents.SignupsChanged);

    await destroyView(ctx.view.id);
    await tryDeleteReply(interaction);
  },
});

const editSignupModal = modal<SignupState>()({
  action: 'edit',
  title: 'Edit Signup',
  fields: {
    message: field.paragraph('Message (optional)', { required: false, maxLength: 500 }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

    const state = ctx.view.state!;
    if (!state.signupId) return;

    const message = values['message'] || undefined;
    await updateSignup(state.signupId, { message });

    await ctx.notify(QueueEntryEvents.SignupsChanged);

    await tryDeleteReply(interaction);
  },
});

export default createView<SignupState>()({
  id: 'qsignup',
  idParams: [],
  events: {},
  defaultState: { mode: 'new', signupId: null },
  subscribesTo: { destroy: [QueueEvents.Destroyed, QueueEntryEvents.Destroyed] },
  guards: { '*': [inGuild] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const state = view.state;

    if (state.mode === 'existing' && state.signupId) {
      return v2(
        linear(
          text('### Your Signup'),
          separator(),
          text("You've already signed up for this game. You can edit your message or withdraw below."),
          separator(),
          buttonRow(
            button(view.customId('edit'), 'Edit', ButtonStyle.Primary),
            button(view.customId('delete'), 'Delete', ButtonStyle.Danger),
          ),
          dismiss.row(view),
        ),
      );
    }

    if (state.selectedRole === 'Backpacker') {
      const entry = state.entry ? await getQueueEntry(state.entry) : undefined;
      const queue = entry ? await getQueue(entry.queue) : undefined;
      const players = (entry ? await listSignups(entry.id) : []).filter(
        (s) => s.role === 'Player' && s.accepted !== false && s.member !== view.member,
      );
      const names = queue
        ? await displayNames(
            client,
            queue.guild,
            players.map((s) => s.member),
          )
        : {};
      return v2(
        linear(
          text(S.proxies.backpackPickTitle),
          text(S.proxies.backpackPickEntryNote),
          separator(),
          ...(players.length > 0
            ? [
                selectRow(
                  select(view.customId('host'), 'Pick a player').addOptions(
                    players.slice(0, 25).map((s) => ({
                      label: names[String(s.member)] ?? String(s.member),
                      description: s.accepted === null ? S.proxies.backpackSignedUp : undefined,
                      value: String(s.member),
                    })),
                  ),
                ),
              ]
            : [text(S.proxies.backpackNobody)]),
          buttonRow(button(view.customId('back'), 'Back', ButtonStyle.Secondary), dismiss.button(view)),
        ),
      );
    }

    return v2(
      linear(
        text('### Sign Up'),
        separator(),
        text('Select a role to sign up for this game.'),
        selectRow(
          select(view.customId('role-select'), 'Select a role').addOptions(
            { label: 'Player', value: 'Player', description: 'Play in the game' },
            { label: 'Storyteller', value: 'Storyteller', description: 'Co-Storytell the game' },
            { label: 'Kibitzer', value: 'Kibitzer', description: 'Spectate the game' },
            { label: 'Backpacker', value: 'Backpacker', description: S.proxies.backpackChoice },
          ),
        ),
        dismiss.row(view),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,

    'role-select': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;

      const role = interaction.values[0] as JoinRole;
      const refused = await refusal(interaction, ctx.ids['qentry']!, role);
      if (refused) {
        await interaction.reply({ content: refused, flags: [MessageFlags.Ephemeral] });
        return;
      }
      // A Backpacker says whom first, from the entry's Player signups; the note comes after.
      if (role === 'Backpacker') {
        await interaction.deferUpdate();
        await ctx.updateState({ selectedRole: role, host: undefined });
        return { action: 'render' };
      }

      await ctx.updateState({ selectedRole: role });

      await messageModal.show(interaction, ctx, { title: `Sign Up as ${role}` });
    },

    host: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await ctx.updateState({ host: interaction.values[0] });
      await messageModal.show(interaction, ctx, { title: 'Ask to backpack' });
    },

    back: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ selectedRole: undefined, host: undefined });
      return { action: 'render' };
    },

    ...messageModal.interactions,

    edit: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await editSignupModal.show(interaction, ctx);
    },

    ...editSignupModal.interactions,

    delete: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const state = ctx.view.state!;
      if (!state.signupId) return;

      await deleteSignup(state.signupId);

      await ctx.notify(QueueEntryEvents.SignupsChanged);

      await tryDeleteReply(interaction);
    },
  },
});
