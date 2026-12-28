import type { Client, MessageReaction, PartialMessageReaction, PartialUser, User } from 'discord.js';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getGame } from '../../../../drizzle/games';
import { getManagedThread, getManagedThreadBySnowflake } from '../../../../drizzle/managed-threads';
import {
  getBoothEcho,
  getBorrowedEmoji,
  getProxiedBySource,
  listMaskedReactions,
  setMaskedReaction,
  toggleMaskedReaction,
  unsetMaskedReaction,
} from '../../../../drizzle/proxies';
import type { Game } from '../../../../schema/core/games.sql';
import { fault, swallow } from '../../errors/record';
import { borrowedSource, heldEmoji } from '../feed/emoji-rules';
import { listBooths } from '../whispers/booths';
import { parseBoothTag } from '../whispers/rules';
import { displayNames } from '../../views/queue/members';
import { reactable, writtenEmoji } from './borrowed-emoji';
import { placeOf } from './listen';
import { counterpartIn, hydraOf, rewriteAsHydra } from './relay';
import { tallyReactions, withReactions } from './relay-rule';
import { HYDRA, hydraModes } from './rules';

type GameRow = typeof Game.$inferSelect;
type Held = (Awaited<ReturnType<typeof listMaskedReactions>>[number] & { name: string })[];
type Spot = { channel: bigint; message: bigint };

/**
 * Reactions in a game that hides its hydras' splits. A head's reaction where
 * the town reads would name them, so it is taken off and held for the hydra
 * (reacting again takes it back). One made in the hydra's booth stays there,
 * among its own heads, and is held on the whisper-thread message it answers;
 * one made in the whisper thread stays too, and is held for whoever made it
 * so the booths can show it. What is held on a message is shown beneath its
 * words when the game's webhook wrote it, and on every side of a whisper.
 *
 * Every emoji held is also on the message as the bot's own reaction, which
 * is the one way a head who may not use an emoji can join it: pressing a
 * reaction that is there needs no right to the emoji, the application's
 * copy of another server's included. The press is taken off and held like
 * any other, as the emoji the copy stands for (`heldAs`).
 */

/** The reaction as it is held on `message`: a press of the bot's copy is the emoji copied. */
const heldAs = async (reaction: MessageReaction | PartialMessageReaction, message: bigint): Promise<string> => {
  const emoji = reaction.emoji.toString();
  const source = borrowedSource(reaction.emoji.name ?? '');
  if (source === null) return emoji;
  const [copy, there] = await Promise.all([getBorrowedEmoji(BigInt(source)), listMaskedReactions(message)]);
  return heldEmoji(
    emoji,
    copy,
    there.map((row) => row.emoji),
  );
};

const show = async (client: Client, game: GameRow, spot: Spot, held: Held, emoji: string): Promise<void> => {
  const channel = await client.channels.fetch(String(spot.channel)).catch(() => null);
  const message =
    channel && 'messages' in channel ? await channel.messages.fetch(String(spot.message)).catch(() => null) : null;
  if (!message) return;

  const wanted = held.some((h) => h.emoji === emoji);

  if (message.webhookId !== null && message.webhookId === String(game.webhook)) {
    // Only the emoji just used is worth a new copy; the rest have theirs already, or are written as they came.
    const tally = await Promise.all(
      tallyReactions(held).map(async (each) => ({
        ...each,
        emoji: await writtenEmoji(client as Client<true>, each.emoji, wanted && each.emoji === emoji),
      })),
    );
    const content = withReactions(message.content, tally);
    if (content.length <= 2000 && content !== message.content) {
      await rewriteAsHydra(client, game, spot.channel, spot.message, content);
    }
  }

  // The bot's own reaction, there to be pressed. An emoji from a server the bot is not in is copied into the
  // application's own to react with.
  const key = await reactable(client as Client<true>, emoji, wanted);
  if (key === null) return;
  const mine = message.reactions.cache.find((r) => (r.emoji.id ?? r.emoji.name) === key);
  if (wanted && !mine?.me) await message.react(key);
  else if (!wanted && mine?.me) await mine.users.remove(client.user!.id);
};

/** Shows what is held on a message wherever it is read: itself, and in a whisper each booth's own copy of it. */
const paint = async (client: Client, game: GameRow, spot: Spot, emoji: string): Promise<void> => {
  const rows = await listMaskedReactions(spot.message);
  const names = await displayNames(
    client,
    game.guild,
    rows.flatMap((row) => (row.member === null ? [] : [row.member])),
  );
  const held: Held = rows.map((row) => ({
    ...row,
    name: row.seat !== null ? (row.nickname ?? HYDRA) : (names[String(row.member)] ?? String(row.member)),
  }));
  // A member's own reaction is on the message already; only the hydras' are the bot's to show there.
  const sides: { spot: Spot; held: Held }[] = [{ spot, held: held.filter((h) => h.seat !== null) }];

  const main = await getManagedThreadBySnowflake(spot.channel);
  if (main?.kind === 'whisper' || main?.kind === 'town') {
    for (const booth of await listBooths(game.id, main)) {
      const there = await counterpartIn(spot.message, booth.thread);
      // A hydra's own booth has its heads' reactions as they made them.
      const lead = parseBoothTag(booth.tag)?.participant;
      if (there) {
        sides.push({
          spot: { channel: booth.thread, message: there },
          held: held.filter((h) => h.seat === null || h.lead !== lead),
        });
      }
    }
  }

  for (const side of sides) {
    await show(client, game, side.spot, side.held, emoji).catch(
      swallow('hydra.reaction.show', 'degraded', undefined, { game: game.id, channel: side.spot.channel }),
    );
  }
};

const follow = async (
  client: Client,
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser,
  change: 'added' | 'removed',
): Promise<void> => {
  if (user.id === client.user?.id || user.bot || !reaction.message.guildId) return;

  const place = await placeOf(reaction.message);
  if (!place) return;
  const game = await getGame(place.game);
  if (!game || game.state !== 'running') return;
  if (hydraModes(await getOrCreateGameSettings(game.id)).splits !== 'hidden') return;
  const speaker = await hydraOf(game.id, BigInt(user.id));
  const here: Spot = { channel: BigInt(reaction.message.channelId), message: BigInt(reaction.message.id) };

  // In a whisper thread itself, or the town's, are those who play alone and those who watch: theirs stay, and reach the booths.
  if ((place.thread?.kind === 'whisper' || place.thread?.kind === 'town') && !speaker) {
    const emoji = await heldAs(reaction, here.message);
    const theirs = { game: game.id, member: BigInt(user.id), ...here, emoji };
    await (change === 'added' ? setMaskedReaction(theirs) : unsetMaskedReaction(theirs));
    await paint(client, game, here, emoji);
    return;
  }
  if (!speaker) return;

  if (place.thread?.kind === 'booth') {
    const booth = parseBoothTag(place.thread.tag);
    if (booth?.participant !== speaker.principal.id) return;
    const main = await getManagedThread(booth.main);
    const origin =
      (await getBoothEcho(here.message))?.origin ?? (await getProxiedBySource(here.message))?.message ?? null;
    if (!main || origin === null) return;

    const emoji = await heldAs(reaction, origin);
    const theirs = { game: game.id, seat: speaker.seat.id, channel: main.thread, message: origin, emoji };
    if (change === 'added') await setMaskedReaction(theirs);
    else {
      // Another head may hold the same one still; the bot's own, there to be pressed, is nobody's.
      const left = await reaction.fetch().catch(() => null);
      if ((left?.count ?? 0) - (left?.me ? 1 : 0) > 0) return;
      await unsetMaskedReaction(theirs);
    }
    await paint(client, game, { channel: main.thread, message: origin }, emoji);
    return;
  }

  // Taking a head's reaction off is the bot's own doing, below. Their own threads are theirs to react in.
  // The town's thread is read by all: a head's reaction there is taken off like one in the channel.
  if (change === 'removed' || (place.thread !== null && !['public', 'town'].includes(place.thread.kind))) return;

  await reaction.users
    .remove(user.id)
    .catch((error: unknown) =>
      fault('hydra.reaction.remove', 'degraded', error, { game: game.id, channel: here.channel }),
    );
  const emoji = await heldAs(reaction, here.message);
  await toggleMaskedReaction({ game: game.id, seat: speaker.seat.id, ...here, emoji });
  await paint(client, game, here, emoji);
};

const guarded =
  (change: 'added' | 'removed') =>
  async (client: Client, reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser) => {
    try {
      await follow(client, reaction, user, change);
    } catch (error) {
      fault('hydra.reaction', 'failed', error, { area: 'hydra', channel: reaction.message.channelId });
    }
  };

export const onReacted = guarded('added');
export const onUnreacted = guarded('removed');
