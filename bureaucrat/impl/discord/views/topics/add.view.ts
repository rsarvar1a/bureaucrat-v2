import type { TextBasedChannel } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage, destroyView } from '../../../../engine/discord/views/lifecycle';
import { notifyContexts } from '../../../../engine/discord/views/notify';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { modal, field } from '../../../../engine/discord/components/modal';
import { accent, text, separator, linear, select, selectRow, v2 } from '../../../../engine/discord/elements';
import { toast, tryDeleteReply } from '../../../../engine/discord/reply';
import { getTopic, insertAnnotation, listTopicsAt, setAnnotationMessage } from '../../../../drizzle/topics';
import { inGuild } from '../../guards';
import { swallow } from '../../errors/record';
import { annotator } from '../../games/topics/access';
import { topicEvents } from './events';
import { S } from '../../../../strings';

/**
 * The message being added, as the menu found it: where it stands (`channel`,
 * `cited`), the message of the game it stands for, and the game channel the
 * topics hang under (`at`). Ids are strings, since state is JSON.
 */
export type AddState = {
  at: string;
  guild: string;
  channel: string;
  cited: string;
  original: string | null;
  exact: boolean;
  picked?: string;
};

const dismiss = dismissButton<AddState>()({ action: 'dismiss' });

const noteModal = modal<AddState>()({
  action: 'note',
  title: S.topics.addModal,
  fields: {
    note: field.paragraph(S.topics.addLabel, { required: false, maxLength: 1500, description: S.topics.addHint }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();
    const state = ctx.view.state;
    const topic = state.picked ? await getTopic(state.picked) : undefined;
    if (!topic) {
      await toast.followUp(interaction, S.errors.topicGone, { accent: accent.warning });
      return { action: 'render' as const };
    }

    const note = values['note'].trim();
    const name = interaction.inCachedGuild() ? interaction.member.displayName : interaction.user.displayName;
    const annotation = await insertAnnotation(
      {
        topic: topic.id,
        game: topic.game,
        author: BigInt(interaction.user.id),
        authorName: name,
        content: note,
        via: 'menu',
      },
      [
        {
          how: 'menu',
          cited: BigInt(state.cited),
          channel: BigInt(state.channel),
          original: state.original === null ? null : BigInt(state.original),
          exact: state.exact,
        },
      ],
    );

    // The thread is told, and that line stands for the annotation: delete it and the annotation is withdrawn.
    const thread = (await interaction.client.channels
      .fetch(String(topic.thread))
      .catch(
        swallow('topic.add.thread', 'degraded', null, { area: 'topics', game: topic.game }),
      )) as TextBasedChannel | null;
    if (thread && 'send' in thread) {
      const link = `https://discord.com/channels/${state.guild}/${state.channel}/${state.cited}`;
      const line = await thread
        .send({ content: S.topics.addedLine(name, link, note), allowedMentions: { parse: [] } })
        .catch(swallow('topic.add.line', 'degraded', null, { area: 'topics', game: topic.game }));
      if (line) await setAnnotationMessage(annotation.id, BigInt(line.id));
    }

    const { viewDefinitions } = await import('../../registry/views');
    await notifyContexts(interaction.client, viewDefinitions, [topicEvents(topic.id).Changed]);
    await destroyView(ctx.view.id);
    await toast.followUp(interaction, S.topics.added(topic.thread), { accent: accent.success, timeoutMs: 10_000 });
    await tryDeleteReply(interaction);
    return { action: 'noop' as const };
  },
});

/**
 * Add to Topic, ephemeral: the topics of the game the message belongs to,
 * and picking one asks what the message shows. The game is the view's
 * entity.
 */
export default createView<AddState>()({
  id: 'topicadd',
  idParams: [],
  events: {},
  guards: { '*': [inGuild], pick: [annotator], 'note-submit': [annotator] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const topics = (await listTopicsAt(view.entityId!, BigInt(view.state.at))).slice(0, 25);
    if (topics.length === 0) {
      return v2(linear(text(S.errors.noTopicsHere), separator(), dismiss.row(view)).setAccentColor(accent.neutral));
    }
    return v2(
      linear(
        text(S.topics.addTitle(topics.length)),
        selectRow(
          select(view.customId('pick'), S.topics.addPick).addOptions(
            topics.map((topic) => ({ label: topic.brief.slice(0, 100), value: topic.id })),
          ),
        ),
        separator(),
        dismiss.row(view),
      ).setAccentColor(accent.brand),
    );
  },

  interactions: {
    ...dismiss.interactions,
    ...noteModal.interactions,

    pick: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      // The modal must be the first answer, so the pick is kept after it opens.
      const picked = interaction.values[0];
      await noteModal.show(interaction, ctx);
      await ctx.updateState({ picked });
    },
  },
});
