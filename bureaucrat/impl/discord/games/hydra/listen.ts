import type { Client, Message, PartialMessage } from 'discord.js';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getGame, getGameByChannel } from '../../../../drizzle/games';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { getManagedThread, getManagedThreadBySnowflake } from '../../../../drizzle/managed-threads';
import {
  clearMouthpieceReply,
  deleteMouthpieceByPrompt,
  getMouthpieceByPrompt,
  getProxiedBySource,
} from '../../../../drizzle/proxies';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';
import { fault, swallow } from '../../errors/record';
import { busyWhispering } from '../whispers/restrict';
import { parseBoothTag } from '../whispers/rules';
import { echoToBooths, followSource, hydraOf, replyIn, speakAs, spokenFrom } from './relay';
import { relayDecision, silencedThere } from './relay-rule';
import { hydraModes } from './rules';
import { denOf } from './speak';

type GameRow = typeof Game.$inferSelect;
type Place = { game: string; thread: { id: string; kind: string; tag: string | null } | null };

const FORGET_AFTER = 60_000;
/** Past this many, the stale ones are dropped before another is kept. */
const PLACES_KEPT = 2000;
/** Channels looked up lately, so a busy server is not a query a message; null is "no game here". */
const places = new Map<string, { place: Place | null; at: number }>();

const placeOf = async (message: Message): Promise<Place | null> => {
  const known = places.get(message.channelId);
  if (known && Date.now() - known.at < FORGET_AFTER) return known.place;

  const row = await getManagedThreadBySnowflake(BigInt(message.channelId));
  const parent = message.channel.isThread() ? message.channel.parentId : null;
  const game = row ? null : await getGameByChannel(BigInt(parent ?? message.channelId));
  const place: Place | null = row
    ? { game: row.game, thread: { id: row.id, kind: row.kind, tag: row.tag } }
    : game
      ? { game: game.id, thread: null }
      : null;

  if (places.size >= PLACES_KEPT) {
    for (const [channel, seen] of places) if (Date.now() - seen.at >= FORGET_AFTER) places.delete(channel);
  }
  places.set(message.channelId, { place, at: Date.now() });
  return place;
};

/** A head typed under their own name where the town reads, in a game that hides its splits: gone, and told why. */
const removeTyped = async (client: Client, message: Message, game: GameRow, leadId: string): Promise<void> => {
  await message
    .delete()
    .catch((error: unknown) =>
      fault('hydra.relay.remove', 'degraded', error, { game: game.id, channel: message.channelId }),
    );
  const den = await denOf(client, leadId);
  if (!den?.isSendable()) return;
  await den
    .send({ content: S.proxies.hydraHiddenNudge(), allowedMentions: { parse: [] } })
    .catch(swallow('hydra.relay.nudge', 'ignored', null));
};

/** What anyone says in a whisper thread reaches the hydras that have only a booth on it. */
const echoTyped = async (client: Client, message: Message, game: GameRow): Promise<void> => {
  const spoken = await spokenFrom(message);
  await echoToBooths(
    client,
    game,
    BigInt(message.channelId),
    {
      username: message.member?.displayName ?? message.author.displayName,
      avatar: message.member?.displayAvatarURL() ?? message.author.displayAvatarURL(),
    },
    { content: spoken.content, files: spoken.files ?? [] },
  );
};

const relayTyped = async (client: Client, message: Message, game: GameRow, place: Place): Promise<void> => {
  const settings = await getOrCreateGameSettings(game.id);
  const modes = hydraModes(settings);
  if (modes.splits === 'hidden' && place.thread?.kind === 'whisper') await echoTyped(client, message, game);
  if (modes.voice !== 'conjoined') return;

  const member = BigInt(message.author.id);
  const speaker = await hydraOf(game.id, member);
  const inDen =
    speaker !== null &&
    place.thread?.kind === 'ST thread' &&
    (await listThreadsOfParticipant(speaker.principal.id)).some((t) => t.id === place.thread!.id);
  const booth = place.thread?.kind === 'booth' ? parseBoothTag(place.thread.tag) : null;
  const inBooth = speaker !== null && booth?.participant === speaker.principal.id;
  // Another hydra's booth, or a Storyteller's own thread with someone else: not this head's to speak in or be removed from.
  if (speaker && !inDen && !inBooth && (place.thread?.kind === 'booth' || place.thread?.kind === 'ST thread')) return;
  const prompt =
    inDen && message.reference?.messageId
      ? await getMouthpieceByPrompt(BigInt(message.reference.messageId))
      : undefined;

  const decision = relayDecision({
    automated: false,
    running: game.state === 'running',
    voice: modes.voice,
    relay: modes.relay,
    hydra: speaker !== null,
    hidden: modes.splits === 'hidden',
    where: inDen ? 'den' : inBooth ? 'booth' : 'game',
    repliesToPrompt: prompt !== undefined && prompt.seat === speaker?.seat.id,
  });
  if (decision === 'ignore' || !speaker) return;

  const source = { message: BigInt(message.id), channel: BigInt(message.channelId) };

  if (decision === 'remove') {
    await removeTyped(client, message, game, speaker.principal.id);
    return;
  }

  if (decision === 'booth') {
    const main = await getManagedThread(booth!.main);
    const said = main
      ? await speakAs(
          client,
          game,
          speaker.seat,
          member,
          main.thread,
          { ...(await spokenFrom(message)), reply: null },
          'booth',
          source,
        )
      : null;
    if (!said?.ok) await message.react('⚠️').catch(() => null);
    return;
  }

  if (decision === 'in-place') {
    const said = await speakAs(
      client,
      game,
      speaker.seat,
      member,
      source.channel,
      await spokenFrom(message),
      'in-place',
      source,
    );
    // The original goes only once the hydra has said it; a refusal leaves it for a Storyteller to see.
    if (said.ok) {
      await message
        .delete()
        .catch((error: unknown) =>
          fault('hydra.relay.remove', 'degraded', error, { game: game.id, channel: source.channel }),
        );
    }
    return;
  }

  const silenced = silencedThere(
    await busyWhispering(game.id, speaker.principal.id),
    prompt!.destination === game.channel,
  );
  // The prompt may name a message to answer: the first reply to it does, and the rest simply follow.
  const reply =
    !silenced && prompt!.replyTo !== null ? await replyIn(client, prompt!.destination, String(prompt!.replyTo)) : null;
  const spoken = { ...(await spokenFrom(message)), reply };
  const said = silenced
    ? null
    : await speakAs(client, game, speaker.seat, member, prompt!.destination, spoken, 'den', source);
  if (said?.ok && prompt!.replyTo !== null) await clearMouthpieceReply(prompt!.id);
  await message.react(said?.ok ? '✅' : silenced ? '🔇' : '⚠️').catch(() => null);
};

/** Every message anyone types: only a head's, in a running conjoined game, goes any further. */
export const onTyped = async (client: Client, message: Message): Promise<void> => {
  if (!message.inGuild() || message.author.bot || message.webhookId !== null || message.system) return;

  const place = await placeOf(message);
  if (!place) return;
  const game = await getGame(place.game);
  if (!game || game.state !== 'running') return;

  try {
    await relayTyped(client, message, game, place);
  } catch (error) {
    fault('hydra.listen', 'failed', error, { area: 'hydra', game: game.id, channel: message.channelId });
  }
};

export const onEdited = async (client: Client, message: Message | PartialMessage): Promise<void> => {
  if (message.author?.bot || message.webhookId) return;
  // The record first: almost no edit is of a message a hydra's words were copied from, and reading one costs a request.
  if (!(await getProxiedBySource(BigInt(message.id)))) return;
  const content = message.partial ? (await message.fetch().catch(() => null))?.content : message.content;
  if (content == null) return;
  await followSource(client, message, { edited: content });
};

export const onDeleted = async (client: Client, message: Message | PartialMessage): Promise<void> => {
  await followSource(client, message, 'deleted');
  // A prompt taken down is no longer listened to.
  await deleteMouthpieceByPrompt(BigInt(message.id));
};
