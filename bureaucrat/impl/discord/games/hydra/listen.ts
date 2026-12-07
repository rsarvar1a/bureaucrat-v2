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
import { standingOf } from '../../../../drizzle/seat-heads';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';
import { fault, swallow } from '../../errors/record';
import { busyWhispering } from '../whispers/restrict';
import { parseBoothTag } from '../whispers/rules';
import { answeredInBooth, echoToBooths, followSource, hydraOf, replyIn, speakAs, spokenFrom } from './relay';
import { relayDecision, silencedThere } from './relay-rule';
import { HYDRA, hydraModes } from './rules';
import { denOf, destinationsFor, repaintDens } from './speak';
import { townChannelOf } from './town';

type GameRow = typeof Game.$inferSelect;
type Place = { game: string; thread: { id: string; kind: string; tag: string | null } | null };

const FORGET_AFTER = 60_000;
/** Past this many, the stale ones are dropped before another is kept. */
const PLACES_KEPT = 2000;
/** Channels looked up lately, so a busy server is not a query a message; null is "no game here". */
const places = new Map<string, { place: Place | null; at: number }>();

export const placeOf = async (message: Message | PartialMessage): Promise<Place | null> => {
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
    BigInt(message.id),
    {
      username: message.member?.displayName ?? message.author.displayName,
      avatar: message.member?.displayAvatarURL() ?? message.author.displayAvatarURL(),
    },
    spoken,
  );
};

/**
 * Someone who plays alone has a side of the town's thread too (`hydra/town.ts`), and what they type there is said
 * in the thread under their own name: nothing of theirs is hidden, the side only lets them be locked out alone.
 */
const relaySolo = async (client: Client, message: Message, game: GameRow, tag: string | null): Promise<void> => {
  const booth = parseBoothTag(tag);
  const member = BigInt(message.author.id);
  const standing = await standingOf(game.id, member);
  if (!booth || !standing?.seat || standing.hydra || standing.principal.id !== booth.participant) return;
  const main = await getManagedThread(booth.main);
  if (main?.kind !== 'town') return;
  if (await busyWhispering(game.id, standing.principal.id)) {
    await message.react('🔇').catch(() => null);
    return;
  }

  const name = message.member?.displayName ?? message.author.displayName;
  const said = await speakAs(
    client,
    game,
    standing.seat,
    member,
    main.thread,
    { ...(await spokenFrom(message)), reply: await answeredInBooth(game, message, main.thread, name) },
    'booth',
    { message: BigInt(message.id), channel: BigInt(message.channelId) },
    { username: name, avatar: message.member?.displayAvatarURL() ?? message.author.displayAvatarURL() },
  );
  if (!said.ok) await message.react('⚠️').catch(() => null);
};

const relayTyped = async (client: Client, message: Message, game: GameRow, place: Place): Promise<void> => {
  const settings = await getOrCreateGameSettings(game.id);
  const modes = hydraModes(settings);
  if (modes.splits === 'hidden' && (place.thread?.kind === 'whisper' || place.thread?.kind === 'town')) {
    await echoTyped(client, message, game);
  }
  if (modes.voice !== 'conjoined') return;

  const member = BigInt(message.author.id);
  const speaker = await hydraOf(game.id, member);
  if (!speaker && place.thread?.kind === 'booth') {
    await relaySolo(client, message, game, place.thread.tag);
    return;
  }
  const inDen =
    speaker !== null &&
    place.thread?.kind === 'den' &&
    (await listThreadsOfParticipant(speaker.principal.id)).some((t) => t.id === place.thread!.id);
  const booth = place.thread?.kind === 'booth' ? parseBoothTag(place.thread.tag) : null;
  const inBooth = speaker !== null && booth?.participant === speaker.principal.id;
  // A thread with the Storytellers is for talk, and another hydra's den or booth is not this head's: nothing typed
  // in any of them is said aloud or taken away.
  if (!inDen && !inBooth && ['booth', 'den', 'ST thread'].includes(place.thread?.kind ?? '')) return;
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
    // The town's thread is the town: a seat in a synchronous whisper says nothing there.
    if (main?.kind === 'town' && (await busyWhispering(game.id, speaker.principal.id))) {
      await message.react('🔇').catch(() => null);
      return;
    }
    const said = main
      ? await speakAs(
          client,
          game,
          speaker.seat,
          member,
          main.thread,
          {
            ...(await spokenFrom(message)),
            reply: await answeredInBooth(game, message, main.thread, speaker.seat.nickname ?? HYDRA),
          },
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

  // The whisper the card points at may have closed since: nothing is said into it, and the card asks again.
  const open = (await destinationsFor(client, game, speaker.principal)).some((d) => d.channel === prompt!.destination);
  if (!open) {
    await repaintDens(client, game).catch(swallow('hydra.den.repaint', 'ignored', undefined, { game: game.id }));
    await message.react('⚠️').catch(() => null);
    return;
  }

  const silenced = silencedThere(
    await busyWhispering(game.id, speaker.principal.id),
    prompt!.destination === (await townChannelOf(game)),
  );
  // The card may name a message to answer: the first reply does, and the rest simply follow.
  const reply =
    !silenced && prompt!.replyTo !== null ? await replyIn(client, prompt!.destination, String(prompt!.replyTo)) : null;
  const spoken = { ...(await spokenFrom(message)), reply };
  const said = silenced
    ? null
    : await speakAs(client, game, speaker.seat, member, prompt!.destination, spoken, 'den', source);
  if (said?.ok && prompt!.replyTo !== null) {
    await clearMouthpieceReply(prompt!.id);
    await repaintDens(client, game).catch(swallow('hydra.den.repaint', 'ignored', undefined, { game: game.id }));
  }

  // The den is an interface, not a log: a reply that was said is consumed, as is one a restart finds said already.
  // One that was not stays, marked, to be read or sent again.
  if (said?.ok || (said && said.reason === 'duplicate')) {
    await message.delete().catch(swallow('hydra.relay.consume', 'ignored', null, { game: game.id }));
    return;
  }
  await message.react(silenced ? '🔇' : '⚠️').catch(() => null);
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
