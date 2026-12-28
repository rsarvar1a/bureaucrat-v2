/** A custom emoji a bot may write as `:name:`, and where it comes from. */
export type Emoji = {
  name: string;
  animated: boolean;
  /** As Discord writes it: what `:name:` becomes when the bot speaks. */
  mention: string;
  url: string;
  /** The game's own server, the application's set (the character icons), or one seen in a game and copied. */
  from: 'server' | 'app' | 'seen';
};

export const emojiUrl = (id: string, animated: boolean): string =>
  `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}`;

const CUSTOM = /<(a?):(\w+):(\d+)>/g;

/** Every custom emoji in some text, as Discord wrote it, once each. */
export const customEmojiIn = (content: string): { token: string; name: string; id: string; animated: boolean }[] => {
  const found = new Map<string, { token: string; name: string; id: string; animated: boolean }>();
  for (const [token, animated, name, id] of content.matchAll(CUSTOM)) {
    found.set(id!, { token, name: name!, id: id!, animated: animated === 'a' });
  }
  return [...found.values()];
};

/** Some text with each custom emoji that `swaps` knows, as Discord wrote it, written as its stand-in; the rest as typed. */
export const swapEmoji = (content: string, swaps: ReadonlyMap<string, string>): string =>
  swaps.size === 0 ? content : content.replace(CUSTOM, (token) => swaps.get(token) ?? token);

/** The emoji a borrowed copy stands for, from the name the copy is kept under. */
export const borrowedSource = (name: string): string | null => /^rx_(\d+)$/.exec(name)?.[1] ?? null;

// Not one Discord already wrote out (`<:imp:123>`), and not the middle of a time (`10:30:45`).
const NAMED = /(?<![<\w]):(\w{2,32}):(?!\d+>)/g;

export const namedEmojiIn = (content: string): string[] => [...new Set([...content.matchAll(NAMED)].map((m) => m[1]!))];

/** `:name:` written out for Discord wherever `find` knows the name; anything else is left as typed. */
export const expandEmoji = (content: string, find: (name: string) => string | null): string =>
  content.replace(NAMED, (typed, name: string) => find(name) ?? typed);

/**
 * An emoji a head calls for by name, as `!12` calls a seat: `!:name:`, only at the start of a word. Discord's own
 * client writes out a name the member may use before it is sent, so `!<:name:1>` is the same wish already granted.
 */
const CALLED = /(^|[\s(])!(?::(\w{2,32}):(?!\d+>)|(<a?:\w+:\d+>))/g;

export const hasCalledEmoji = (content: string): boolean => new RegExp(CALLED.source).test(content);

/** `!:name:` written out for Discord wherever `find` knows the name, and left as typed, mark and all, where it does not. */
export const expandCalledEmoji = (content: string, find: (name: string) => string | null): string =>
  content.replace(CALLED, (typed: string, before: string, name: string | undefined, written: string | undefined) => {
    const emoji = written ?? find(name!);
    return emoji === null ? typed : `${before}${emoji}`;
  });

/**
 * A reaction as it is held. One made with the application's copy of an emoji (pressing the bot's own reaction) is
 * the emoji it copies: as that is held on the message already, else by the name the copy was taken under. With
 * neither it stays the copy.
 */
export const heldEmoji = (
  emoji: string,
  copy: { name: string | null; animated: boolean } | undefined,
  held: readonly string[],
): string => {
  const source = borrowedSource(customEmojiIn(emoji)[0]?.name ?? '');
  if (source === null) return emoji;
  const there = held.find((each) => customEmojiIn(each)[0]?.id === source);
  if (there !== undefined) return there;
  return copy?.name ? `<${copy.animated ? 'a' : ''}:${copy.name}:${source}>` : emoji;
};

/** The first emoji of a name, as spelled, else whatever the case: the list's order is the order of preference. */
export const emojiFinder = (list: Emoji[]) => {
  const exact = new Map<string, Emoji>();
  const loose = new Map<string, Emoji>();
  for (const emoji of list) {
    if (!exact.has(emoji.name)) exact.set(emoji.name, emoji);
    if (!loose.has(emoji.name.toLowerCase())) loose.set(emoji.name.toLowerCase(), emoji);
  }
  return (name: string): Emoji | null => exact.get(name) ?? loose.get(name.toLowerCase()) ?? null;
};
