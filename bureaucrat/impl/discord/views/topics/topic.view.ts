import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { modal, field } from '../../../../engine/discord/components/modal';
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
import { countAnnotations, getTopic, updateTopic } from '../../../../drizzle/topics';
import { inGuild } from '../../guards';
import { swallow } from '../../errors/record';
import { annotator } from '../../games/topics/access';
import { BRIEF_MAX, COVERS, KINDS, SPAN_MAX, isCover, isKind, threadName } from '../../games/topics/rules';
import { TopicEvents } from './events';
import { S } from '../../../../strings';

type Empty = Record<string, never>;

const whenModal = modal<Empty>()({
  action: 'when',
  title: S.topics.whenTitle,
  fields: {
    span: field.short(S.topics.whenLabel, { required: false, maxLength: SPAN_MAX, placeholder: S.topics.whenHint }),
  },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();
    await updateTopic(ctx.view.entityId!, { span: values['span'].trim() || null });
    return { action: 'render' as const };
  },
});

const briefModal = modal<Empty>()({
  action: 'brief',
  title: S.topics.briefTitle,
  fields: { brief: field.paragraph(S.topics.briefLabel, { minLength: 1, maxLength: BRIEF_MAX }) },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();
    const brief = values['brief'].trim();
    if (!brief) {
      await toast.followUp(interaction, S.errors.briefNeeded, { accent: accent.warning });
      return { action: 'render' as const };
    }
    await updateTopic(ctx.view.entityId!, { brief });
    // The thread is named for its brief. Discord allows a rename only twice in ten minutes, so a miss is let go.
    if (interaction.channel?.isThread()) {
      await interaction.channel
        .setName(threadName(brief))
        .catch(swallow('topic.rename', 'ignored', null, { area: 'topics' }));
    }
    return { action: 'render' as const };
  },
});

/**
 * A topic's card, the first message of its thread and there for good: what
 * the topic is about, its scope, and the controls that set the scope. Whoever
 * may annotate in the server may set it (`annotator`). A scope left
 * unsaid is filled in later by whoever reads the record.
 */
export default createView<Empty>()({
  id: 'topic',
  idParams: [],
  events: TopicEvents,
  defaultState: {},
  subscribesTo: { render: [TopicEvents.Changed] },
  guards: {
    '*': [inGuild],
    kind: [annotator],
    covers: [annotator],
    when: [annotator],
    'when-submit': [annotator],
    brief: [annotator],
    'brief-submit': [annotator],
  },

  render: async (view, _db, client) => {
    const topic = await getTopic(view.entityId!);
    if (!topic) return v2(linear(text(S.errors.topicGone)).setAccentColor(accent.neutral));
    const annotations = await countAnnotations(topic.id);

    return {
      ...v2(
        linear(
          text(S.topics.title(topic.brief)),
          text(S.topics.scope(topic.kind, topic.span, topic.covers)),
          separator(),
          selectRow(
            select(view.customId('kind'), S.topics.pickKind)
              .setMinValues(0)
              .addOptions(
                KINDS.map((kind) => ({
                  label: S.topics.KIND_NAMES[kind]!,
                  description: S.topics.KIND_HINTS[kind]!,
                  value: kind,
                  default: topic.kind === kind,
                })),
              ),
          ),
          selectRow(
            select(view.customId('covers'), S.topics.pickCovers)
              .setMinValues(0)
              .setMaxValues(COVERS.length)
              .addOptions(
                COVERS.map((cover) => ({
                  label: S.topics.COVER_NAMES[cover]!,
                  value: cover,
                  default: topic.covers.includes(cover),
                })),
              ),
          ),
          buttonRow(
            button(view.customId('when'), S.topics.whenButton, ButtonStyle.Secondary),
            button(view.customId('brief'), S.topics.briefButton, ButtonStyle.Secondary),
          ),
          separator(),
          text(`${S.topics.count(annotations)}\n${S.topics.how(client.user!.id)}`),
        ).setAccentColor(accent.brand),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...whenModal.interactions,
    ...briefModal.interactions,

    kind: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const kind = interaction.values[0];
      await updateTopic(ctx.view.entityId!, { kind: kind && isKind(kind) ? kind : null });
      return { action: 'render' };
    },

    covers: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await updateTopic(ctx.view.entityId!, { covers: interaction.values.filter(isCover) });
      return { action: 'render' };
    },

    when: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const topic = await getTopic(ctx.view.entityId!);
      await whenModal.show(interaction, ctx, { values: { span: topic?.span ?? '' } });
    },

    brief: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      const topic = await getTopic(ctx.view.entityId!);
      await briefModal.show(interaction, ctx, { values: { brief: topic?.brief ?? '' } });
    },
  },
});
