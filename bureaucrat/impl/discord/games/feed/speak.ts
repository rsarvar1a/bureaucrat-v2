import type { Client } from 'discord.js';
import { getProxiedByKey } from '../../../../drizzle/proxies';
import { listOpenWhispersOf } from '../../../../drizzle/whispers';
import { withLock } from '../../../../utilities/lock';
import { replyIn, speakAs } from '../hydra/relay';
import { busyWhispering } from '../whispers/restrict';
import type { Readable, Reader } from './reader';
import { withEmoji } from './emoji';
import { ownFace, speakable, voiceOf } from './rules';

export const CONTENT_LENGTH = 2000;

export type SpeakRefusal =
  | 'not-seated'
  | 'ended'
  | 'not-readable'
  | 'not-writable'
  | 'silenced'
  | 'capped'
  | 'empty'
  | 'too-long'
  | 'bad-reply'
  | 'in-progress'
  | 'key-reused'
  | 'failed';

export type Spoke = { ok: true; message: bigint; channel: bigint } | { ok: false; reason: SpeakRefusal };

/** Each place the reader reads, and whether its seat may speak there now. */
export const speakingIn = async (
  reader: Reader,
  channels: Readable[],
): Promise<Map<bigint, ReturnType<typeof speakable>>> => {
  const { game, standing } = reader;
  if (!standing.seat || game.state === 'completed') {
    return new Map(channels.map((channel) => [channel.id, 'not-writable' as const]));
  }

  const [busy, whispers] = await Promise.all([
    busyWhispering(game.id, standing.principal.id),
    listOpenWhispersOf(game.id, standing.principal.id),
  ]);
  const open = new Set(
    whispers
      .filter((w) => w.members.some((m) => m.participant.id === standing.principal.id && m.part.endedAt === null))
      .map((w) => w.thread.thread),
  );
  const town = channels.some((channel) => channel.kind === 'town' && channel.id !== game.channel);
  return new Map(
    channels.map((channel) => [
      channel.id,
      speakable({
        kind: channel.kind,
        announcements: town && channel.id === game.channel,
        busy,
        open: open.has(channel.id),
      }),
    ]),
  );
};

/**
 * Says something as the reader's seat, through the webhook that speaks for
 * hydras. One at a time per seat, so a burst arrives in the order it was
 * sent. `key` is the bot's own: the same key again says nothing and answers
 * with what was said the first time.
 */
export const speak = (
  client: Client,
  reader: Reader,
  channels: Readable[],
  said: { channel: bigint; content: string; replyTo: string | null; key: string },
): Promise<Spoke> => {
  const { game, standing, bot, settings } = reader;
  const seat = standing.seat;
  if (!seat) return Promise.resolve({ ok: false, reason: 'not-seated' });
  if (game.state === 'completed') return Promise.resolve({ ok: false, reason: 'ended' });

  return withLock(`speak:${seat.id}`, async (): Promise<Spoke> => {
    const earlier = await getProxiedByKey(bot.member, said.key);
    if (earlier) {
      if (earlier.game !== game.id) return { ok: false, reason: 'key-reused' };
      return earlier.message === null
        ? { ok: false, reason: 'in-progress' }
        : { ok: true, message: earlier.message, channel: earlier.channel };
    }

    if (said.content.trim() === '') return { ok: false, reason: 'empty' };
    if (said.content.length > CONTENT_LENGTH) return { ok: false, reason: 'too-long' };

    const place = channels.find((channel) => channel.id === said.channel);
    if (!place) return { ok: false, reason: 'not-readable' };
    const may = (await speakingIn(reader, channels)).get(place.id) ?? 'not-writable';
    if (may !== 'ok') return { ok: false, reason: may };

    const reply = said.replyTo === null ? null : await replyIn(client, place.id, said.replyTo);
    if (said.replyTo !== null && reply === null) return { ok: false, reason: 'bad-reply' };

    const username = voiceOf({
      kind: place.kind,
      shared: standing.hydra,
      hidden: settings.hydraSplits === 'hidden',
      nickname: seat.nickname,
      bot: bot.name,
    });
    const face =
      bot.avatar !== null &&
      ownFace({
        kind: place.kind,
        shared: standing.hydra,
        hidden: settings.hydraSplits === 'hidden',
        seatAvatar: seat.avatar !== null,
      });
    const result = await speakAs(
      client,
      game,
      seat,
      bot.member,
      place.id,
      { content: await withEmoji(client as Client<true>, game.guild, said.content), reply },
      'api',
      undefined,
      { key: said.key, ...(username === null ? {} : { username }), ...(face ? { avatar: bot.avatar! } : {}) },
    );
    if (result.ok) return { ok: true, message: BigInt(result.message.id), channel: place.id };
    return { ok: false, reason: result.reason === 'duplicate' ? 'in-progress' : result.reason };
  });
};
