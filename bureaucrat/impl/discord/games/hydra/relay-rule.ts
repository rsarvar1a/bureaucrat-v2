export type Voice = 'separable' | 'conjoined';
export type Relay = 'in-place' | 'den';

export type Typed = {
  /** A bot's, a webhook's or Discord's own message is never anybody's to relay: this is also what stops a loop. */
  automated: boolean;
  running: boolean;
  voice: Voice;
  relay: Relay;
  /** The author is a head of a seat that is shared. */
  hydra: boolean;
  /** The game hides who is in which hydra. */
  hidden: boolean;
  /** Where it was typed: the hydra's own thread, its own side of a whisper, or anywhere else in the game. */
  where: 'den' | 'booth' | 'game';
  repliesToPrompt: boolean;
};

export type RelayDecision = 'ignore' | 'in-place' | 'mouthpiece' | 'booth' | 'remove';

/**
 * What becomes of a message a member typed in a game. Only a conjoined
 * game's hydras are spoken for. Their own thread is where they talk among
 * themselves and to the Storytellers, so nothing typed there is said aloud
 * but a reply to a prompt that asks for exactly that; anywhere else, the
 * message is replaced by the hydra's when the game relays in place, and
 * taken away when the game hides who its hydras are.
 */
export const relayDecision = (typed: Typed): RelayDecision => {
  if (typed.automated || !typed.running || typed.voice !== 'conjoined' || !typed.hydra) return 'ignore';
  if (typed.where === 'den') return typed.repliesToPrompt ? 'mouthpiece' : 'ignore';
  // A booth is a hydra's side of a whisper: all of it is said to the other side.
  if (typed.where === 'booth') return 'booth';
  // Typed under a head's own name where the town reads, it would give the split away.
  if (typed.hidden) return 'remove';
  return typed.relay === 'in-place' ? 'in-place' : 'ignore';
};

/**
 * A seat in an open synchronous whisper may not write in the game channel
 * itself (`member-overwrite-rule.ts`), and the mask is no way round that;
 * threads stay open to it.
 */
export const silencedThere = (silenced: boolean, destinationIsChannel: boolean): boolean =>
  silenced && destinationIsChannel;

export type DestinationKind = 'town' | 'public' | 'whisper';
export type Destination = { kind: DestinationKind; channel: bigint; label: string };

/** Where a hydra may speak: the game channel, its public threads, and the whispers its seat is in. */
export const destinationsOf = (
  gameChannel: bigint,
  publicThreads: { thread: bigint; tag: string | null }[],
  whispers: { thread: bigint; label: string }[],
): Destination[] => [
  { kind: 'town', channel: gameChannel, label: 'Town square' },
  ...publicThreads.map((t) => ({ kind: 'public' as const, channel: t.thread, label: t.tag ?? 'Thread' })),
  ...whispers.map((w) => ({ kind: 'whisper' as const, channel: w.thread, label: w.label })),
];

export type ReplyTarget = { channel: string | null; message: string };

const SNOWFLAKE = /^\d{17,20}$/;
const MESSAGE_LINK =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/channels\/\d+\/(\d{17,20})\/(\d{17,20})\/?$/;

/**
 * The message a head names to answer: a link to it, which also says where
 * it is, or its id alone, which is looked for where the hydra is to speak.
 */
export const replyTarget = (input: string): ReplyTarget | null => {
  const given = input.trim().replace(/^<|>$/g, '');
  if (SNOWFLAKE.test(given)) return { channel: null, message: given };
  const link = MESSAGE_LINK.exec(given);
  return link ? { channel: link[1]!, message: link[2]! } : null;
};

const LIMIT = 2000;

/**
 * What the relayed message opens with when the original replied to something: who and what, linked to it. With no
 * `url` the answered message cannot be pointed at from where this is read, and the line stands unlinked.
 */
export const quoteLine = (author: string, excerpt: string, url: string | null): string => {
  const flat = excerpt.replace(/\s+/g, ' ').trim();
  const short = flat.length > 80 ? `${flat.slice(0, 79)}…` : flat;
  const who = url ? `[${author}](${url})` : `**${author}**`;
  return `-# ↩ ${who}${short ? `: ${short.replace(/[[\]]/g, '')}` : ''}`;
};

export const messageLink = (guild: bigint | string, channel: bigint | string, message: bigint | string): string =>
  `https://discord.com/channels/${guild}/${channel}/${message}`;

/** The words as Discord will take them: 2000 characters a message, the quote on the first. */
export const relayChunks = (content: string, quote: string | null): string[] => {
  const whole = quote ? `${quote}\n${content}` : content;
  if (whole.length <= LIMIT) return [whole];
  const chunks: string[] = [];
  for (let at = 0; at < whole.length; at += LIMIT) chunks.push(whole.slice(at, at + LIMIT));
  return chunks;
};

/** Opens every line the bot adds for the hydras' reactions, so it is told from a line the author wrote. */
const REACTION_MARK = '\u200b';

export type ReactionTally = { emoji: string; names: string[] };

/** Who holds what, one line an emoji, in the order each was first used. */
export const tallyReactions = (held: { emoji: string; name: string }[]): ReactionTally[] => {
  const tally = new Map<string, string[]>();
  for (const { emoji, name } of held) tally.set(emoji, [...(tally.get(emoji) ?? []), name]);
  return [...tally].map(([emoji, names]) => ({ emoji, names }));
};

/** About as much as fits on a line of small print before Discord wraps it. */
const REACTION_WIDTH = 80;
/** A custom emoji is long to write and two characters wide to read. */
const shownLength = (text: string): number => text.replace(/<a?:\w+:\d+>/g, '__').length;

/**
 * A relayed message's words with the reactions held on it beneath them, replacing whatever lines it had:
 * `👍 (Red, Blue); ❤️ (Green)`, on one line while that reads as one and on as many as it takes after.
 */
export const withReactions = (content: string, reactions: ReactionTally[]): string => {
  const words = content
    .split('\n')
    .filter((line) => !line.startsWith(`-# ${REACTION_MARK}`))
    .join('\n')
    .trimEnd();

  const lines: string[] = [];
  for (const { emoji, names } of reactions) {
    const part = `${emoji} (${names.join(', ')})`;
    const last = lines.at(-1);
    if (last !== undefined && shownLength(`${last}; ${part}`) <= REACTION_WIDTH)
      lines[lines.length - 1] = `${last}; ${part}`;
    else lines.push(part);
  }
  return [...(words === '' ? [] : [words]), ...lines.map((line) => `-# ${REACTION_MARK}${line}`)].join('\n');
};

/**
 * A ping a head can type without Discord's own `@`, which would name a member
 * and, in a private thread, add them to it: `!12` is the seat numbered 12 and
 * `!st` (or `!storyteller`) the Storytellers. Only at the start of a word, so `wow!12` and `!!`
 * are left alone.
 */
const PING = /(^|[\s(])!(\d{1,2}|st|storytellers?)(?!\w)/gi;

export const hasPings = (content: string): boolean => new RegExp(PING.source, 'i').test(content);

/**
 * The words with each ping written out by `write`, and the seats that were
 * pinged, once each. A ping `write` has no answer for (no such seat) stays as
 * it was typed.
 */
export const expandPings = (
  content: string,
  write: (target: number | 'st') => string | null,
): { content: string; seats: number[] } => {
  const seats = new Set<number>();
  const expanded = content.replace(PING, (whole: string, before: string, token: string) => {
    const target = /^\d+$/.test(token) ? Number(token) : ('st' as const);
    const written = write(target);
    if (written === null) return whole;
    if (target !== 'st') seats.add(target);
    return `${before}${written}`;
  });
  return { content: expanded, seats: [...seats] };
};
