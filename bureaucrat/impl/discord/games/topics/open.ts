import { ChannelType, ThreadAutoArchiveDuration, type Client, type TextChannel } from 'discord.js';
import { insertTopic, type TopicRow } from '../../../../drizzle/topics';
import { swallow } from '../../errors/record';
import { spawnByRoute } from '../create';
import type { Place } from './place';
import { threadName } from './rules';

export const TOPIC_CARD = 'topic';

/**
 * Opens a topic on an ended game: a public thread under the game's channel
 * (or its copy), the topic's row, and its card as the thread's first message.
 * Null where the thread could not be made.
 */
export const openTopic = async (
  client: Client,
  place: Place,
  guild: bigint,
  brief: string,
  openedBy: bigint,
): Promise<TopicRow | null> => {
  const channel = (await client.channels
    .fetch(String(place.channel))
    .catch(
      swallow('topic.open.channel', 'failed', null, { area: 'topics', game: place.game.id }),
    )) as TextChannel | null;
  if (!channel || !('threads' in channel)) return null;

  const thread = await channel.threads
    .create({
      name: threadName(brief),
      type: ChannelType.PublicThread,
      autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
      reason: `Topic on ${place.game.name}`,
    })
    .catch(swallow('topic.open.thread', 'failed', null, { area: 'topics', game: place.game.id }));
  if (!thread) return null;

  const topic = await insertTopic({
    game: place.game.id,
    guild,
    channel: place.channel,
    thread: BigInt(thread.id),
    brief,
    openedBy,
  });
  await spawnByRoute(TOPIC_CARD, { client, channel: thread }, { entityId: topic.id, ids: { topic: topic.id } });
  return topic;
};
