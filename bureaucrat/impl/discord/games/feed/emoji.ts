import type { Client } from 'discord.js';
import { listNamedBorrowedEmojis, useBorrowedEmoji } from '../../../../drizzle/proxies';
import { swallow } from '../../errors/record';
import { reactable } from '../hydra/borrowed-emoji';
import {
  borrowedSource,
  customEmojiIn,
  emojiFinder,
  emojiUrl,
  expandCalledEmoji,
  expandEmoji,
  hasCalledEmoji,
  namedEmojiIn,
  type Emoji,
} from './emoji-rules';

/** No message is worth more requests than this: the application's emoji are made one at a time. */
const KEPT_PER_MESSAGE = 5;

/**
 * Keeps the custom emoji of something said in a game with a bot in it. One
 * from a server the bot is in can be written already; one from anywhere else
 * (a member with Nitro) is copied into the application's set, as a hydra's
 * reactions are (`hydra/borrowed-emoji.ts`), so a bot that read it can write
 * it. Each sighting counts as a use, which is what keeps a copy from eviction.
 */
export const keepEmoji = async (client: Client<true>, content: string): Promise<void> => {
  for (const emoji of customEmojiIn(content).slice(0, KEPT_PER_MESSAGE)) {
    if (borrowedSource(emoji.name) !== null) continue;
    await reactable(client, emoji.token, true).catch(swallow('feed.emoji.keep', 'ignored', null));
  }
};

const entry = (
  emoji: { id: string; name: string | null; animated: boolean | null },
  from: Emoji['from'],
): Emoji | null => {
  if (!emoji.name) return null;
  const animated = emoji.animated ?? false;
  return {
    name: emoji.name,
    animated,
    mention: `<${animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`,
    url: emojiUrl(emoji.id, animated),
    from,
  };
};

/**
 * Every custom emoji a bot in this server's games may write, by name: the
 * server's own first, then the application's (the character icons), then the
 * copies of what has been seen. A copy goes by the name of the emoji it
 * stands for, and is written as the copy.
 */
export const emojiOf = async (client: Client<true>, guild: bigint): Promise<Emoji[]> => {
  const server = [...(client.guilds.cache.get(String(guild))?.emojis.cache.values() ?? [])];
  const app = [...client.application.emojis.cache.values()].filter((e) => borrowedSource(e.name ?? '') === null);
  const seen = await listNamedBorrowedEmojis();
  return [
    ...server.map((e) => entry(e, 'server')),
    ...app.map((e) => entry(e, 'app')),
    ...seen.map(
      (row): Emoji => ({
        name: row.name!,
        animated: row.animated,
        mention: `<${row.animated ? 'a' : ''}:rx_${row.source}:${row.emoji}>`,
        url: emojiUrl(String(row.emoji), row.animated),
        from: 'seen',
      }),
    ),
  ].filter((e): e is Emoji => e !== null);
};

const namedWith = async (
  client: Client<true>,
  guild: bigint,
  content: string,
  expand: typeof expandEmoji,
): Promise<string> => {
  const find = emojiFinder(await emojiOf(client, guild));
  const used = new Set<string>();
  const written = expand(content, (name) => {
    const emoji = find(name);
    if (emoji?.from === 'seen') used.add(borrowedSource(customEmojiIn(emoji.mention)[0]!.name)!);
    return emoji?.mention ?? null;
  });
  for (const source of used) await useBorrowedEmoji(BigInt(source));
  return written;
};

/** What a bot wrote with each `:name:` it may use written out for Discord. */
export const withEmoji = async (client: Client<true>, guild: bigint, content: string): Promise<string> =>
  namedEmojiIn(content).length === 0 ? content : namedWith(client, guild, content, expandEmoji);

/**
 * What a member typed for a seat to say, with each `!:name:` written out: the way to an emoji they may not use
 * themselves (another server's, seen here and copied, or the application's own), by the same names a bot seat has.
 */
export const withCalledEmoji = async (client: Client, guild: bigint, content: string): Promise<string> =>
  !hasCalledEmoji(content) || !client.isReady() ? content : namedWith(client, guild, content, expandCalledEmoji);
