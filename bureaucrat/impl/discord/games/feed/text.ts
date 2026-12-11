import type { Message, PartialMessage } from 'discord.js';
import { feedHasMessage, feedOriginOf } from '../../../../drizzle/feed';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getParticipantByMember } from '../../../../drizzle/participants';
import { getProxiedBySource } from '../../../../drizzle/proxies';
import { fault } from '../../errors/record';
import { placeOf } from '../hydra/listen';
import { keepEmoji } from './emoji';
import { hasBots, record } from './record';
import { recordsTyped } from './rules';

/** A text event's payload, as stored: `present.ts` turns it into what a reader is shown. */
export type Said = {
  /** The Discord user who typed it; null for a webhook, which has no member behind it. */
  author: string | null;
  webhook: boolean;
  /** Posted by the bot itself, as itself. */
  own: boolean;
  name: string;
  content: string;
  replyTo: string | null;
  attachments: { name: string; url: string; contentType: string | null; size: number }[];
};

const TEXT_DISPLAY = 10;

/** The words of a Components V2 message, which has no `content`: its text displays, top to bottom. */
const displayed = (node: unknown): string[] => {
  if (Array.isArray(node)) return node.flatMap(displayed);
  if (node === null || typeof node !== 'object') return [];
  const { type, content, components, accessory } = node as Record<string, unknown>;
  return [
    ...(type === TEXT_DISPLAY && typeof content === 'string' ? [content] : []),
    ...displayed(components),
    ...displayed(accessory),
  ];
};

const textOf = (message: Message): string =>
  message.content !== ''
    ? message.content
    : displayed(message.components.map((component) => component.toJSON())).join('\n');

const attachmentsOf = (message: Message): Said['attachments'] =>
  [...message.attachments.values()].map((file) => ({
    name: file.name,
    url: file.url,
    contentType: file.contentType,
    size: file.size,
  }));

/** The game a message belongs to, if that game has a feed. */
const feedOf = async (message: Message | PartialMessage) => {
  if (!message.inGuild()) return null;
  const place = await placeOf(message);
  return place && (await hasBots(place.game)) ? place : null;
};

/**
 * Everything said in a game that has a bot in it, for the bot to read. Called
 * after the relay has dealt with the message, so what it took away and said
 * again as a seat is already on record as that.
 */
export const recordTyped = async (message: Message): Promise<void> => {
  try {
    if (message.system) return;
    const place = await feedOf(message);
    if (!place) return;

    const webhook = message.webhookId !== null;
    const own = !webhook && message.author.id === message.client.user.id;
    const typed = !webhook && !message.author.bot;
    const [settings, participant, relayed] = await Promise.all([
      getOrCreateGameSettings(place.game),
      typed ? getParticipantByMember(place.game, BigInt(message.author.id)) : undefined,
      typed ? getProxiedBySource(BigInt(message.id)) : undefined,
    ]);
    const kept = recordsTyped({
      place: place.thread?.kind ?? null,
      hidden: settings.hydraSplits === 'hidden',
      role: participant?.role ?? null,
      relayed: relayed !== undefined && relayed.via !== 'booth',
    });
    if (!kept) return;

    const content = textOf(message);
    if (content === '' && message.attachments.size === 0) return;

    const said: Said = {
      author: webhook ? null : message.author.id,
      webhook,
      own,
      name: message.member?.displayName ?? message.author.displayName,
      content,
      replyTo: message.reference?.messageId ?? null,
      attachments: attachmentsOf(message),
    };
    await record(place.game, [
      {
        kind: 'message.created',
        origin: own ? 'game' : 'player',
        channel: BigInt(message.channelId),
        message: BigInt(message.id),
        payload: said,
      },
    ]);
    // After the record, and not waited for: a copy is a request or two, and the feed should not wait on it.
    if (!own && message.client.isReady()) void keepEmoji(message.client, content);
  } catch (error) {
    fault('feed.text', 'degraded', error, { area: 'feed', channel: message.channelId });
  }
};

/**
 * An edit to something the feed holds. The bot's own messages are left out:
 * a card is edited every time it repaints, and what it shows arrives as events.
 */
export const recordEdited = async (message: Message | PartialMessage): Promise<void> => {
  try {
    if (message.author?.id === message.client.user.id && !message.webhookId) return;
    const place = await feedOf(message);
    if (!place || !(await feedHasMessage(place.game, BigInt(message.id)))) return;

    const full = message.partial ? await message.fetch().catch(() => null) : message;
    if (!full) return;
    await record(place.game, [
      {
        kind: 'message.edited',
        origin: 'player',
        channel: BigInt(full.channelId),
        message: BigInt(full.id),
        payload: { content: textOf(full), attachments: attachmentsOf(full) },
      },
    ]);
  } catch (error) {
    fault('feed.text.edit', 'degraded', error, { area: 'feed', channel: message.channelId });
  }
};

export const recordDeleted = async (message: Message | PartialMessage): Promise<void> => {
  try {
    const place = await feedOf(message);
    const origin = place ? await feedOriginOf(place.game, BigInt(message.id)) : null;
    if (!place || !origin) return;
    await record(place.game, [
      {
        kind: 'message.deleted',
        origin,
        channel: BigInt(message.channelId),
        message: BigInt(message.id),
        payload: {},
      },
    ]);
  } catch (error) {
    fault('feed.text.delete', 'degraded', error, { area: 'feed', channel: message.channelId });
  }
};
