import {
  PermissionFlagsBits,
  type Client,
  type Message,
  type PartialMessage,
  type TextChannel,
  type Webhook,
} from 'discord.js';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getGame, updateGame } from '../../../../drizzle/games';
import { listThreadsOfParticipant } from '../../../../drizzle/managed-thread-participants';
import { getManagedThreadBySnowflake, listManagedThreads } from '../../../../drizzle/managed-threads';
import {
  deleteProxied,
  getBoothEcho,
  getBoothEchoOf,
  getProxiedByMessage,
  getProxiedBySource,
  insertBoothEchoes,
  insertProxied,
  listMaskedReactions,
  setProxiedMessage,
  type ProxiedRow,
} from '../../../../drizzle/proxies';
import { standingOf, type Standing } from '../../../../drizzle/seat-heads';
import { listSeating } from '../../../../drizzle/seating';
import { isVirtual } from '../../../../utilities/virtual';
import { S } from '../../../../strings';
import { displayNames } from '../../views/queue/members';
import { denOf } from './speak';
import type { Game } from '../../../../schema/core/games.sql';
import type { Seating } from '../../../../schema/core/seating.sql';
import { fault } from '../../errors/record';
import { claimPost, placeIn, releasePost } from '../caps/count';
import { tellSeat } from '../caps/notices';
import { ensureWebhook } from '../../rest/webhook';
import { trackedRoles } from '../roles';
import { boothsOf, parseBoothTag } from '../whispers/rules';
import { withCalledEmoji } from '../feed/emoji';
import { withBorrowedEmoji, writtenEmoji } from './borrowed-emoji';
import {
  expandPings,
  hasPings,
  messageLink,
  quoteLine,
  relayChunks,
  replyTarget,
  tallyReactions,
  withReactions,
} from './relay-rule';
import { HYDRA, hydraAvatar, seatPersona, speaksAsSeat } from './rules';

type GameRow = typeof Game.$inferSelect;
type SeatRow = typeof Seating.$inferSelect;
type Via = ProxiedRow['via'];

/** What the bot needs on the game channel to speak for a hydra and to take a head's own message away. */
export const VOICE_PERMISSIONS = [
  ['Manage Webhooks', PermissionFlagsBits.ManageWebhooks],
  ['Manage Messages', PermissionFlagsBits.ManageMessages],
  ['Attach Files', PermissionFlagsBits.AttachFiles],
  ['Read Message History', PermissionFlagsBits.ReadMessageHistory],
] as const;

/** Which of them the bot lacks on the game channel; all of them when the channel cannot be reached. */
export const missingVoicePermissions = async (client: Client, game: GameRow): Promise<string[]> => {
  const channel = await client.channels.fetch(String(game.channel)).catch(() => null);
  const me = channel && 'guild' in channel ? channel.guild.members.me : null;
  if (!channel || !me || !('permissionsFor' in channel)) return VOICE_PERMISSIONS.map(([label]) => label);
  const held = channel.permissionsFor(me);
  return VOICE_PERMISSIONS.filter(([, flag]) => !held.has(flag)).map(([label]) => label);
};

/** The seat a member speaks for: a head of a hydra, or anyone seated where splits are hidden (`speaksAsSeat`). */
export const hydraOf = async (
  gameId: string,
  member: bigint,
): Promise<(Standing & { seat: SeatRow; hydra: true }) | null> => {
  const standing = await standingOf(gameId, member);
  if (!standing?.seat) return null;
  const { hydraSplits } = standing.hydra ? { hydraSplits: 'known' as const } : await getOrCreateGameSettings(gameId);
  return speaksAsSeat(standing.hydra, hydraSplits) ? { ...standing, seat: standing.seat, hydra: true } : null;
};

const webhookOf = async (client: Client, game: GameRow): Promise<{ webhook: Webhook; channel: TextChannel }> => {
  const channel = (await client.channels.fetch(String(game.channel))) as TextChannel;
  // Read again: another relay may have made the webhook since this game row was loaded.
  const stored = (await getGame(game.id))?.webhook ?? game.webhook;
  const webhook = await ensureWebhook(client, channel, stored, (id) => updateGame(game.id, { webhook: id }), {
    name: 'Bureaucrat hydras',
    reason: `Game: ${game.name}`,
    operation: 'hydra.webhook.lookup',
  });
  return { webhook, channel };
};

const AVATAR_FRESH_FOR = 6 * 60 * 60_000;
/** Uploaded pictures by the message that keeps them, and when each link was read. */
const avatars = new Map<string, { url: string; at: number }>();

/**
 * The picture a hydra speaks under. An uploaded one is kept as a message
 * (`Seating.avatar` is then that message's link) because Discord signs an
 * attachment's own link for a day or so: the message is read again for a
 * fresh one. If the message is gone the hydra falls back to its identicon.
 */
export const avatarOf = async (client: Client, seat: Pick<SeatRow, 'id' | 'avatar'>): Promise<string> => {
  const kept = seat.avatar ? replyTarget(seat.avatar) : null;
  if (!kept?.channel) return hydraAvatar(seat);

  const known = avatars.get(seat.avatar!);
  if (known && Date.now() - known.at < AVATAR_FRESH_FOR) return known.url;

  const channel = await client.channels.fetch(kept.channel).catch(() => null);
  const message =
    channel && 'messages' in channel
      ? await channel.messages.fetch({ message: kept.message, force: true }).catch(() => null)
      : null;
  const url = message?.attachments.find((a) => a.contentType?.startsWith('image/') ?? false)?.url;
  if (!url) return hydraAvatar({ id: seat.id, avatar: null });

  avatars.set(seat.avatar!, { url, at: Date.now() });
  return url;
};

type Seated = Awaited<ReturnType<typeof listSeating>>[number];

/**
 * What was typed with its pings written out (`expandPings`), and never so as
 * to bring anyone into a thread or tell them of one they are not part of.
 * A seat the bot speaks for is written by name, and told in its den only when
 * it can read what pinged it (`tellPinged`). The Storytellers are their
 * role's mention wherever it is said, a whisper's thread included, since
 * they are in it already. A member who plays as themselves is mentioned only
 * where the town reads and named in a private thread. `copies` is the same
 * for a booth, a seat's own side, where nobody is mentioned at all.
 */
export const withPings = async (
  client: Client,
  game: GameRow,
  content: string,
  destination: bigint,
): Promise<{ content: string; copies: string; pinged: Seated[]; seats: number[] }> => {
  if (!hasPings(content)) return { content, copies: content, pinged: [], seats: [] };

  const [seating, settings, roles, place] = await Promise.all([
    listSeating(game.id),
    getOrCreateGameSettings(game.id),
    trackedRoles(game.id),
    getManagedThreadBySnowflake(destination),
  ]);
  const open = destination === game.channel || place?.kind === 'public' || place?.kind === 'town';
  const names = await displayNames(
    client,
    game.guild,
    seating.flatMap((row) => (row.member === null ? [] : [row.member])),
  );

  const write = (mention: boolean, callSt: boolean) => (target: number | 'st') => {
    if (target === 'st') return callSt && roles.Storyteller ? `<@&${roles.Storyteller}>` : '**Storytellers**';
    const row = seating.find((r) => r.seat.seat === target);
    if (!row || row.member === null) return null;
    if (speaksAsSeat(row.heads.length > 0, settings.hydraSplits)) {
      return `**${row.seat.nickname ?? seatPersona(row.seat.seat)}**`;
    }
    return mention && !isVirtual(row.member)
      ? `<@${row.member}>`
      : `**${names[String(row.member)] ?? seatPersona(row.seat.seat)}**`;
  };

  // The Storytellers are in every thread a seat speaks in, so their mention brings nobody new there.
  const expanded = expandPings(content, write(open, true));
  const pinged = seating.filter(
    (row) => expanded.seats.includes(row.seat.seat) && speaksAsSeat(row.heads.length > 0, settings.hydraSplits),
  );
  return {
    content: expanded.content,
    copies: expandPings(content, write(false, false)).content,
    pinged,
    seats: expanded.seats,
  };
};

/**
 * Tells each pinged hydra in its den, where its heads can be mentioned for
 * real, with a link to the message as they can open it: their own booth's
 * copy when it was said in a thread they are not in. Never the seat that
 * said it, and never a seat that cannot read it: a ping in a whisper tells
 * only the seats in that whisper, or it would tell the rest that it exists.
 */
export const tellPinged = async (
  client: Client,
  game: GameRow,
  pinged: Seated[],
  from: string | null,
  destination: bigint,
  message: bigint,
): Promise<void> => {
  const others = pinged.filter((row) => row.seat.id !== from && row.seat.player !== null);
  if (others.length === 0) return;

  const main = await getManagedThreadBySnowflake(destination);
  const everyone = destination === game.channel || main?.kind === 'public' || main?.kind === 'town';
  const booths = main ? boothsOf(await listManagedThreads(game.id, 'booth'), main.id) : [];
  for (const row of others) {
    try {
      const booth = booths.find((b) => parseBoothTag(b.tag)?.participant === row.seat.player);
      const present =
        everyone ||
        booth !== undefined ||
        (main !== undefined && (await listThreadsOfParticipant(row.seat.player!)).some((t) => t.id === main.id));
      if (!present) continue;

      const copy = booth ? await getBoothEchoOf(message, booth.thread) : undefined;
      const url =
        booth && copy
          ? messageLink(game.guild, booth.thread, copy.message)
          : messageLink(game.guild, destination, message);
      // A bot head hears of it through its feed, not a mention.
      const heads = [row.member!, ...row.heads.map((head) => head.member)].filter((member) => !isVirtual(member));
      if (heads.length === 0) continue;
      const den = await denOf(client, row.seat.player!);
      if (!den?.isSendable()) continue;
      await den.send({
        content: S.proxies.hydraPinged(
          url,
          heads.map((member) => `<@${member}>`),
        ),
        allowedMentions: { users: heads.map(String) },
      });
    } catch (error) {
      fault('hydra.ping.tell', 'degraded', error, { game: game.id, channel: destination });
    }
  }
};

export type Spoken = {
  content: string;
  files?: { attachment: string; name: string }[];
  /**
   * What the original replied to, when it did: `message` is the answered message where this is to be said, and
   * `url` is null when it cannot be pointed at from there.
   */
  reply?: { author: string; excerpt: string; url: string | null; message?: bigint | null } | null;
};

export type SpeakResult =
  | { ok: true; message: Message }
  | { ok: false; reason: 'duplicate' | 'empty' | 'failed' | 'capped' };

/**
 * Says something as a hydra in the game channel or one of its threads. The
 * record comes first, keyed on the head's own message when there is one, so
 * the same message is never said twice; a file Discord will not take again is
 * left out with a note rather than lose the words. A bot seat gives a `key`
 * of its own for the same purpose, and may give the name and picture to speak under.
 *
 * Said where the town reads, it is one of the seat's public messages
 * (`caps/count.ts`): past a hard cap it is not said (`capped`), and the seat
 * is told in its thread with the Storytellers.
 */
export const speakAs = async (
  client: Client,
  game: GameRow,
  seat: SeatRow,
  author: bigint,
  destination: bigint,
  spoken: Spoken,
  via: Via,
  source?: { message: bigint; channel: bigint },
  options: { key?: string; username?: string; avatar?: string } = {},
): Promise<SpeakResult> => {
  const files = spoken.files ?? [];
  if (spoken.content.trim() === '' && files.length === 0) return { ok: false, reason: 'empty' };

  const row = await insertProxied({
    game: game.id,
    seat: seat.id,
    author,
    via,
    source: source?.message ?? null,
    sourceChannel: source?.channel ?? null,
    channel: destination,
    key: options.key ?? null,
  });
  if (!row) return { ok: false, reason: 'duplicate' };

  const claim = await claimPost(game, seat.id, () => placeIn(client, game, destination)).catch((error: unknown) => {
    // The count is not worth the message: said uncounted.
    fault('caps.claim', 'ignored', error, { area: 'caps', game: game.id, channel: destination });
    return { counted: false as const };
  });
  if (claim.counted && !claim.allowed) {
    await deleteProxied(row.id);
    await tellSeat(client, game, seat, claim);
    return { ok: false, reason: 'capped' };
  }

  try {
    const { webhook } = await webhookOf(client, game);
    const roles = Object.values(await trackedRoles(game.id)).filter((id) => id != null);
    const quote = spoken.reply ? quoteLine(spoken.reply.author, spoken.reply.excerpt, spoken.reply.url) : null;
    // An emoji of a server the bot is not in (a head with Nitro) is said as the application's copy of it.
    // One called for by name (`!:name:`) is written out first, for a head who may not use it.
    const called = await withCalledEmoji(client, game.guild, spoken.content);
    const typed = await withBorrowedEmoji(client, game.guild, called);
    const pinging = await withPings(client, game, typed, destination);
    const chunks = relayChunks(pinging.content, quote);
    const avatar = options.avatar ?? (await avatarOf(client, seat));
    const username = options.username ?? seat.nickname ?? HYDRA;

    let last: Message | null = null;
    for (const [i, content] of chunks.entries()) {
      const final = i === chunks.length - 1;
      const payload = {
        username: username.slice(0, 80),
        avatarURL: avatar,
        content,
        // Players, and the game's own roles; never everyone.
        allowedMentions: { parse: ['users' as const], roles: roles.map(String) },
        ...(destination === game.channel ? {} : { threadId: String(destination) }),
      };
      try {
        last = await webhook.send(final ? { ...payload, files } : payload);
      } catch (error) {
        if (!final || files.length === 0) throw error;
        fault('hydra.relay.files', 'degraded', error, { game: game.id, channel: destination });
        last = await webhook.send({
          ...payload,
          content: `${content}\n-# *(an attachment could not be carried over)*`.slice(0, 2000),
        });
      }
    }

    await setProxiedMessage(row.id, BigInt(last!.id), pinging.seats);
    if (destination !== game.channel) {
      await echoToBooths(
        client,
        game,
        destination,
        BigInt(last!.id),
        { username, avatar },
        { ...spoken, content: pinging.copies },
        via === 'booth' ? (seat.player ?? undefined) : undefined,
      );
    }
    await tellPinged(client, game, pinging.pinged, seat.id, destination, BigInt(last!.id));
    await tellSeat(client, game, seat, claim);
    return { ok: true, message: last! };
  } catch (error) {
    // Nothing was said: without the row, the same message may be tried again.
    await deleteProxied(row.id);
    await releasePost(claim).catch(() => undefined);
    fault('hydra.relay', 'failed', error, { game: game.id, channel: destination });
    return { ok: false, reason: 'failed' };
  }
};

/**
 * Copies what was said in a whisper thread (`origin`, the message there)
 * into the booths that are sides of it (`whispers/booths.ts`), under the
 * speaker's name; `except` is the hydra, by its lead, whose own booth it was
 * typed in. Each copy is recorded, and a reply opens with a quote that links
 * to the answered message as that booth has it. A copy that fails is a line
 * missing from one side, recorded and no more: the thread itself has it.
 */
export const echoToBooths = async (
  client: Client,
  game: GameRow,
  whisperThread: bigint,
  origin: bigint,
  voice: { username: string; avatar?: string | null },
  spoken: Spoken,
  except?: string,
): Promise<void> => {
  const main = await getManagedThreadBySnowflake(whisperThread);
  if (!main || (main.kind !== 'whisper' && main.kind !== 'town')) return;
  const booths = boothsOf(await listManagedThreads(game.id, 'booth'), main.id).filter(
    (booth) => parseBoothTag(booth.tag)?.participant !== except,
  );
  if (booths.length === 0) return;

  const { webhook } = await webhookOf(client, game);
  // Already done for what a hydra said; what a member typed in the thread itself comes here as it was.
  const body = await withBorrowedEmoji(client, game.guild, spoken.content);
  for (const booth of booths) {
    try {
      const answered = spoken.reply?.message ? await counterpartIn(spoken.reply.message, booth.thread) : null;
      const quote = spoken.reply
        ? quoteLine(
            spoken.reply.author,
            spoken.reply.excerpt,
            answered ? messageLink(game.guild, booth.thread, answered) : null,
          )
        : null;
      const chunks = relayChunks(body, quote).filter((chunk) => chunk !== '');
      const payload = {
        username: voice.username.slice(0, 80),
        ...(voice.avatar ? { avatarURL: voice.avatar } : {}),
        allowedMentions: { parse: [] },
        threadId: String(booth.thread),
      };
      const copies: Message[] = [];
      for (const content of chunks.slice(0, -1)) copies.push(await webhook.send({ ...payload, content }));
      const content = chunks.at(-1);
      copies.push(await webhook.send({ ...payload, ...(content ? { content } : {}), files: spoken.files ?? [] }));
      await insertBoothEchoes(
        copies.map((copy) => ({ game: game.id, origin, channel: booth.thread, message: BigInt(copy.id) })),
      );
    } catch (error) {
      fault('hydra.booth.echo', 'degraded', error, { game: game.id, channel: booth.thread });
    }
  }
};

/**
 * A whisper-thread message as one booth has it: what its own heads typed
 * when the hydra said it from there, else the copy the bot made.
 */
export const counterpartIn = async (origin: bigint, booth: bigint): Promise<bigint | null> => {
  const said = await getProxiedByMessage(origin);
  if (said?.via === 'booth' && said.sourceChannel === booth) return said.source;
  return (await getBoothEchoOf(origin, booth))?.message ?? null;
};

/**
 * What a message typed in a booth answers, as the whisper thread (`main`)
 * knows it. A head's own message there is quoted under the hydra's name:
 * the other side must never read who typed it.
 */
export const answeredInBooth = async (
  game: GameRow,
  message: Message,
  main: bigint,
  hydra: string,
): Promise<Spoken['reply']> => {
  const id = message.reference?.messageId;
  const replied = id ? await message.fetchReference().catch(() => null) : null;
  if (!id || !replied) return null;

  const origin = (await getBoothEcho(BigInt(id)))?.origin ?? (await getProxiedBySource(BigInt(id)))?.message ?? null;
  return {
    author: replied.author.bot ? quoteOf(replied).author : hydra,
    excerpt: replied.content,
    url: origin ? messageLink(game.guild, main, origin) : null,
    message: origin,
  };
};

const quoteOf = (replied: Message): NonNullable<Spoken['reply']> => ({
  author: replied.member?.displayName ?? replied.author.displayName,
  excerpt: replied.content,
  url: replied.url,
  message: BigInt(replied.id),
});

/** What a head's own message carries over: its words, its files, and what it answered. */
export const spokenFrom = async (message: Message): Promise<Spoken> => {
  const replied = message.reference?.messageId ? await message.fetchReference().catch(() => null) : null;
  return {
    content: message.content,
    files: [...message.attachments.values()].map((a) => ({ attachment: a.url, name: a.name })),
    reply: replied ? quoteOf(replied) : null,
  };
};

/**
 * A message a head named to answer (`replyTarget`), as the quote the hydra's
 * message opens with: a webhook cannot reply, so this stands in for one.
 * Null when it is not in `destination`: a reply answers where it is said.
 */
export const replyIn = async (
  client: Client,
  destination: bigint,
  messageId: string,
): Promise<NonNullable<Spoken['reply']> | null> => {
  const channel = await client.channels.fetch(String(destination)).catch(() => null);
  if (!channel || !('messages' in channel)) return null;
  const replied = await channel.messages.fetch(messageId).catch(() => null);
  return replied ? quoteOf(replied) : null;
};

const relayedOf = async (client: Client, game: GameRow, row: ProxiedRow) => {
  const { webhook } = await webhookOf(client, game);
  const threadId = row.channel === game.channel ? undefined : String(row.channel);
  return { webhook, threadId };
};

/** Rewrites any message the game's webhook wrote, in the game channel or one of its threads. */
export const rewriteAsHydra = async (
  client: Client,
  game: GameRow,
  channel: bigint,
  message: bigint,
  content: string,
): Promise<void> => {
  const { webhook } = await webhookOf(client, game);
  await webhook.editMessage(String(message), {
    content,
    ...(channel === game.channel ? {} : { threadId: String(channel) }),
  });
};

/** A relayed message rewritten: by the head editing the reply it was copied from, or `/hydra edit`. */
export const editRelayed = async (
  client: Client,
  game: GameRow,
  row: ProxiedRow,
  content: string,
): Promise<boolean> => {
  if (row.message === null || content.trim() === '') return false;
  try {
    const { webhook, threadId } = await relayedOf(client, game, row);
    // The hydras' reactions are lines of the message itself (`hydra/reactions.ts`), and outlast its words.
    const held = (await listMaskedReactions(row.message))
      .filter((r) => r.seat !== null)
      .map((r) => ({ emoji: r.emoji, name: r.nickname ?? HYDRA }));
    const tally = await Promise.all(
      tallyReactions(held).map(async (each) => ({
        ...each,
        emoji: await writtenEmoji(client as Client<true>, each.emoji, false),
      })),
    );
    const called = await withCalledEmoji(client, game.guild, content);
    const typed = await withBorrowedEmoji(client, game.guild, called);
    const written = (await withPings(client, game, typed, row.channel)).content;
    const whole = withReactions(written.slice(0, 2000), tally);
    await webhook.editMessage(String(row.message), {
      content: whole.length <= 2000 ? whole : written.slice(0, 2000),
      ...(threadId ? { threadId } : {}),
    });
    return true;
  } catch (error) {
    fault('hydra.relay.edit', 'degraded', error, { game: game.id, channel: row.channel });
    return false;
  }
};

export const deleteRelayed = async (client: Client, game: GameRow, row: ProxiedRow): Promise<boolean> => {
  try {
    if (row.message !== null) {
      const { webhook, threadId } = await relayedOf(client, game, row);
      await webhook.deleteMessage(String(row.message), threadId);
    }
    await deleteProxied(row.id);
    return true;
  } catch (error) {
    fault('hydra.relay.delete', 'degraded', error, { game: game.id, channel: row.channel });
    return false;
  }
};

/**
 * A head changed or took back what they typed in a booth, and the hydra's copy follows. Only there: an in-place
 * original and a reply in the den are deleted by the bot itself once said (`/hydra edit` and `unsay` are for those).
 */
export const followSource = async (
  client: Client,
  message: Message | PartialMessage,
  change: { edited: string } | 'deleted',
): Promise<void> => {
  const row = await getProxiedBySource(BigInt(message.id));
  if (!row || row.via !== 'booth') return;
  const game = await getGame(row.game);
  if (!game) return;
  if (change === 'deleted') await deleteRelayed(client, game, row);
  else await editRelayed(client, game, row, change.edited);
};
