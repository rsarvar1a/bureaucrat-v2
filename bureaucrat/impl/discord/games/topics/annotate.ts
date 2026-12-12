import { MessageReferenceType, type Client, type Message, type PartialMessage } from 'discord.js';
import { notifyContexts } from '../../../../engine/discord/views/notify';
import {
  deleteAnnotationByMessage,
  getAnnotationByMessage,
  getTopicByThread,
  insertAnnotation,
  reviseAnnotation,
  type Citation,
  type TopicRow,
} from '../../../../drizzle/topics';
import { actorOfMember } from '../../access';
import { fault, swallow } from '../../errors/record';
import { topicEvents } from '../../views/topics/events';
import { annotates } from './access';
import { originalOf, placeOfTopic, type Place } from './place';
import { annotationOf, forwardsBefore, linksIn, type Earlier } from './rules';

const publish = async (client: Client, topic: string): Promise<void> => {
  const { viewDefinitions } = await import('../../registry/views');
  await notifyContexts(client, viewDefinitions, [topicEvents(topic).Changed]);
};

const forwardOf = (message: Message): Earlier['forwardOf'] =>
  message.reference?.type === MessageReferenceType.Forward && message.reference.messageId
    ? { channel: message.reference.channelId, message: message.reference.messageId }
    : null;

/** Collects citations, each message once, resolving each to the message of the game it stands for. */
const citer = (place: Place) => {
  const seen = new Set<bigint>();
  const out: Citation[] = [];
  return {
    out,
    async add(how: Citation['how'], channel: bigint | null, cited: bigint, trusted = false): Promise<void> {
      if (seen.has(cited)) return;
      seen.add(cited);
      const found = await originalOf(place, channel, cited, trusted);
      out.push({ how, cited, channel, original: found?.original ?? null, exact: found?.exact ?? true });
    },
  };
};

/**
 * What an annotation points at and what it continues. In order: the forward
 * it replies to, the forwards its author sent in just before it, and the
 * links in what it says. A reply to another annotation of the topic makes it
 * a part of that one.
 */
const bind = async (
  message: Message,
  topic: TopicRow,
  place: Place,
  said: string,
): Promise<{ citations: Citation[]; partOf: string | null }> => {
  const cite = citer(place);
  let partOf: string | null = null;

  if (message.reference?.messageId && message.reference.type !== MessageReferenceType.Forward) {
    const target = await message
      .fetchReference()
      .catch(swallow('topic.bind.reply', 'ignored', null, { area: 'topics' }));
    const forwarded = target ? forwardOf(target) : null;
    if (forwarded) {
      await cite.add('forward', BigInt(forwarded.channel), BigInt(forwarded.message));
    } else if (target) {
      const parent = await getAnnotationByMessage(BigInt(target.id));
      if (parent && parent.topic === topic.id && parent.deletedAt === null) partOf = parent.partOf ?? parent.id;
    }
  }

  const before = await message.channel.messages
    .fetch({ before: message.id, limit: 25 })
    .catch(swallow('topic.bind.before', 'ignored', null, { area: 'topics' }));
  const earlier: Earlier[] = [...(before?.values() ?? [])].map((sent) => ({
    author: sent.author.id,
    forwardOf: forwardOf(sent),
  }));
  for (const forwarded of forwardsBefore(message.author.id, earlier)) {
    await cite.add('forward', BigInt(forwarded.channel), BigInt(forwarded.message));
  }

  for (const link of linksIn(said)) {
    if (link.guild === message.guildId) await cite.add('link', BigInt(link.channel), BigInt(link.message));
  }
  return { citations: cite.out, partOf };
};

const nameOf = (message: Message): string => message.member?.displayName ?? message.author.displayName;

/** The topic a message was typed in, and what it annotates, if it is an annotation at all. */
const read = async (message: Message): Promise<{ topic: TopicRow; said: string } | null> => {
  if (message.author.bot || !message.inGuild() || !message.channel.isThread()) return null;
  const said = annotationOf(message.client.user.id, message.content);
  if (said === null) return null;
  const topic = await getTopicByThread(BigInt(message.channelId));
  return topic ? { topic, said } : null;
};

/**
 * A message typed in a topic's thread becomes an annotation if it asks to
 * be one. The paperclip says it was taken. Anything else is left alone.
 */
export const onAnnotated = async (message: Message): Promise<void> => {
  const found = await read(message);
  if (!found) return;
  try {
    // Someone the server does not let annotate is told so by the mark, and nothing is kept.
    const member = message.member ?? (await message.guild?.members.fetch(message.author.id));
    if (!member || !(await annotates(found.topic.guild, actorOfMember(member)))) {
      await message.react('🚫').catch(swallow('topic.annotate.react', 'ignored', null, { area: 'topics' }));
      return;
    }
    const place = await placeOfTopic(found.topic);
    if (!place) return;
    const { citations, partOf } = await bind(message, found.topic, place, found.said);
    await insertAnnotation(
      {
        topic: found.topic.id,
        game: found.topic.game,
        author: BigInt(message.author.id),
        authorName: nameOf(message),
        content: found.said,
        message: BigInt(message.id),
        partOf,
        via: 'message',
      },
      citations,
    );
    await message.react('📎').catch(swallow('topic.annotate.react', 'ignored', null, { area: 'topics' }));
    await publish(message.client, found.topic.id);
  } catch (error) {
    fault('topic.annotate', 'failed', error, { area: 'topics', game: found.topic.game });
  }
};

/** An annotation edited is read again; one edited so that it no longer asks to be one is withdrawn. */
export const onAnnotationEdited = async (after: Message | PartialMessage): Promise<void> => {
  const existing = await getAnnotationByMessage(BigInt(after.id));
  if (existing?.via === 'menu') return;
  try {
    const message = after.partial ? await after.fetch() : after;
    if (!existing) {
      await onAnnotated(message);
      return;
    }
    const found = await read(message);
    if (!found) {
      await deleteAnnotationByMessage(BigInt(after.id));
    } else {
      const place = await placeOfTopic(found.topic);
      if (!place) return;
      const { citations, partOf } = await bind(message, found.topic, place, found.said);
      await reviseAnnotation(existing.id, { content: found.said, partOf, authorName: nameOf(message) }, citations);
    }
    await publish(after.client, existing.topic);
  } catch (error) {
    fault('topic.annotate.edit', 'failed', error, { area: 'topics' });
  }
};

/** An annotation whose message is deleted (or the bot's line for one added from the menu) is withdrawn. */
export const onAnnotationDeleted = async (message: Message | PartialMessage): Promise<void> => {
  try {
    const gone = await deleteAnnotationByMessage(BigInt(message.id));
    if (gone) await publish(message.client, gone.topic);
  } catch (error) {
    fault('topic.annotate.delete', 'failed', error, { area: 'topics' });
  }
};
