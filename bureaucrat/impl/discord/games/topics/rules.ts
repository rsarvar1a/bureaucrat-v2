/**
 * The pure rules of topics: what a topic may be said to be about, which
 * messages in its thread are annotations, and what they point at. No imports,
 * so every rule here is tested without a socket.
 */

/** What kind of thing a topic is commentary on. The keys are stored; the words are in `S.topics`. */
export const KINDS = ['plan', 'contingency', 'read', 'bluff', 'mistake', 'good_play', 'outcome'] as const;
export type Kind = (typeof KINDS)[number];

/** What part of the game a topic covers. Any number may be picked. */
export const COVERS = [
  'socials',
  'mechanics',
  'strategy',
  'deception',
  'information',
  'voting',
  'storytelling',
] as const;
export type Cover = (typeof COVERS)[number];

export const isKind = (value: string): value is Kind => (KINDS as readonly string[]).includes(value);
export const isCover = (value: string): value is Cover => (COVERS as readonly string[]).includes(value);

/**
 * Whether a member may take part in topics: open one, set its scope, annotate.
 * With no roles set everyone who can see the archive may; with any set, one of
 * them is needed, and a Manager needs none.
 */
export const mayAnnotate = (allowed: readonly bigint[], held: readonly bigint[], manager: boolean): boolean =>
  allowed.length === 0 || manager || held.some((role) => allowed.includes(role));

export const BRIEF_MAX = 300;
export const SPAN_MAX = 80;

/** A thread's name from a topic's brief: one line, inside Discord's hundred characters. */
export const threadName = (brief: string): string => `📝 ${brief.replace(/\s+/g, ' ').trim()}`.slice(0, 96);

/**
 * What a message annotates, if it is an annotation: it begins by mentioning
 * the bot and the word `annotate`. Everything else typed in a topic's thread
 * is talk, and no part of the record. The text may be empty: a forward or a
 * link can be the whole of it.
 */
export const annotationOf = (botId: string, content: string): string | null => {
  const match = new RegExp(`^\\s*<@!?${botId}>\\s*annotate(?![a-z])[\\s:,-]*`, 'i').exec(content);
  return match ? content.slice(match[0].length).trim() : null;
};

export type Link = { guild: string; channel: string; message: string };

/** Every message link in a piece of text, in order, each once. */
export const linksIn = (content: string): Link[] => {
  const seen = new Set<string>();
  const out: Link[] = [];
  for (const match of content.matchAll(
    /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/channels\/(\d+)\/(\d+)\/(\d+)/g,
  )) {
    if (seen.has(match[3]!)) continue;
    seen.add(match[3]!);
    out.push({ guild: match[1]!, channel: match[2]!, message: match[3]! });
  }
  return out;
};

/** A message as the forwards-before rule sees it. */
export type Earlier = { author: string; forwardOf: { channel: string; message: string } | null };

/**
 * The messages an annotation takes with it: those its author forwarded into
 * the thread just before it, back to the first thing of theirs that was not
 * a forward. What others typed in between does not break the run. `earlier`
 * is newest first; the result is in the order they were forwarded.
 */
export const forwardsBefore = (author: string, earlier: Earlier[]): { channel: string; message: string }[] => {
  const out: { channel: string; message: string }[] = [];
  for (const message of earlier) {
    if (message.author !== author) continue;
    if (message.forwardOf === null) break;
    out.push(message.forwardOf);
  }
  return out.reverse();
};
