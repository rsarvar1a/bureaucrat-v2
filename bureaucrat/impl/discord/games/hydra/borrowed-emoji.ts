import type { Client } from 'discord.js';
import {
  countBorrowedEmojis,
  deleteBorrowedEmoji,
  getBorrowedEmoji,
  insertBorrowedEmoji,
  nameBorrowedEmoji,
  stalestBorrowedEmoji,
  useBorrowedEmoji,
} from '../../../../drizzle/proxies';
import { swallow } from '../../errors/record';
import { customEmojiIn, swapEmoji } from '../feed/emoji-rules';

/**
 * How many emoji the bot keeps copies of, across every server. The
 * application has 2000 slots and the character icons (`emoji-sync.ts`) take
 * their share of them.
 */
export const BORROWED_CAP = 1000;

const CUSTOM = /^<(a?):(\w+):(\d+)>$/;

/** Named for the emoji it copies: never a character's name, which `emoteFinder` would then find. */
const borrowedName = (source: string) => `rx_${source}`;

const makeRoom = async (client: Client<true>): Promise<void> => {
  while ((await countBorrowedEmojis()) >= BORROWED_CAP) {
    const least = await stalestBorrowedEmoji();
    if (!least) return;
    await client.application.emojis
      .delete(String(least.emoji))
      .catch(swallow('hydra.emoji.evict', 'ignored', undefined));
    await deleteBorrowedEmoji(least.id);
  }
};

/**
 * What the bot can react with for an emoji as Discord writes it: the
 * character itself, a custom emoji's id where the bot may use it, or else the
 * id of the application's copy of it. With `borrow` a copy is made when there
 * is none, which is the only time one is counted as used; null when there is
 * no copy, or none could be made.
 *
 * The bot itself may use the emoji of any server it is in. A webhook may
 * not: one from another server shows only where everyone may use external
 * emoji. So `home`, the server it is to be written in, narrows "may use"
 * to that server's own and the application's.
 */
export const reactable = async (
  client: Client<true>,
  emoji: string,
  borrow: boolean,
  home?: bigint,
): Promise<string | null> => {
  const custom = CUSTOM.exec(emoji);
  if (!custom) return emoji;
  const [, animated, called, source] = custom as unknown as [string, string, string, string];
  const mine =
    home === undefined
      ? client.emojis.cache.has(source)
      : (client.guilds.cache.get(String(home))?.emojis.cache.has(source) ?? false);
  if (mine || client.application.emojis.cache.has(source)) return source;

  const known = borrow ? await useBorrowedEmoji(BigInt(source)) : await getBorrowedEmoji(BigInt(source));
  if (known && borrow && known.name === null) await nameBorrowedEmoji(BigInt(source), called, animated === 'a');
  if (known || !borrow) return known ? String(known.emoji) : null;

  await makeRoom(client);
  const copy = await client.application.emojis.create({
    attachment: `https://cdn.discordapp.com/emojis/${source}.${animated ? 'gif' : 'png'}`,
    name: borrowedName(source),
  });
  if (
    await insertBorrowedEmoji({
      source: BigInt(source),
      emoji: BigInt(copy.id),
      name: called,
      animated: animated === 'a',
    })
  )
    return copy.id;

  // Two reactions at once: the other's copy is the one on record.
  await client.application.emojis.delete(copy.id).catch(swallow('hydra.emoji.evict', 'ignored', undefined));
  return String((await getBorrowedEmoji(BigInt(source)))?.emoji ?? copy.id);
};

/**
 * An emoji as the game's webhook is to write it. The webhook is the
 * application's own, so it may write the application's emoji: a copy stands
 * in for an emoji from a server the bot is not in, which would otherwise
 * show only where everyone may use external emoji. The original is kept when
 * there is no copy.
 */
export const writtenEmoji = async (
  client: Client<true>,
  emoji: string,
  borrow: boolean,
  home?: bigint,
): Promise<string> => {
  const custom = CUSTOM.exec(emoji);
  if (!custom) return emoji;
  const key = await reactable(client, emoji, borrow, home).catch(swallow('hydra.emoji.borrow', 'degraded', null));
  return key === null || key === custom[3] ? emoji : `<${custom[1]}:${borrowedName(custom[3]!)}:${key}>`;
};

/** A copy is a request or two before the message can be said, so only this many are made for one; a copy there already costs nothing. */
const COPIED_PER_MESSAGE = 10;

/**
 * Something typed, as the game's webhook in `guild` is to say it: every
 * custom emoji that server does not have is written as the application's
 * copy of it, made now if there is none. One that cannot be copied, or is
 * past `COPIED_PER_MESSAGE` new ones, stays as typed. Never throws, and
 * what it wrote reads the same through it again.
 */
export const withBorrowedEmoji = async (client: Client, guild: bigint, content: string): Promise<string> => {
  const found = customEmojiIn(content);
  if (found.length === 0 || !client.isReady()) return content;

  const swaps = new Map<string, string>();
  let made = 0;
  for (const emoji of found) {
    const known = await writtenEmoji(client, emoji.token, false, guild);
    if (known !== emoji.token) {
      swaps.set(emoji.token, known);
      // Counted as used, which is what keeps the copy from eviction.
      await useBorrowedEmoji(BigInt(emoji.id)).catch(swallow('hydra.emoji.borrow', 'ignored', undefined));
      continue;
    }
    if (made >= COPIED_PER_MESSAGE) continue;
    const copied = await writtenEmoji(client, emoji.token, true, guild);
    if (copied === emoji.token) continue;
    swaps.set(emoji.token, copied);
    made += 1;
  }
  return swapEmoji(content, swaps);
};
