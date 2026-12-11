/** The kinds of place a bot seat may read, as the interface names them. */
export type ChannelKind = 'town' | 'public' | 'storyteller' | 'den' | 'whisper';

/**
 * How a managed thread a seat is in appears in its feed, or null when it
 * does not. A booth is never read: what is said in one is said again in the
 * thread it is a side of, which the feed reads directly.
 */
export const kindOfThread = (kind: string): ChannelKind | null => {
  switch (kind) {
    case 'ST thread':
      return 'storyteller';
    case 'public':
    case 'den':
    case 'whisper':
    case 'town':
      return kind;
    default:
      return null;
  }
};

export type Speaking = {
  kind: ChannelKind;
  /** The game channel of a game whose town talks in a thread of its own: left to the Storytellers. */
  announcements: boolean;
  /** The seat is in an unfinished synchronous whisper. */
  busy: boolean;
  /** For a whisper: the seat is in it and has not ended its part. */
  open: boolean;
};

/**
 * Whether a seat may speak in a place it reads, by the rules a person in it
 * is held to: a seat in a synchronous whisper is silent in the town, and a
 * whisper it has left or that has closed is only to be read.
 */
export const speakable = (place: Speaking): 'ok' | 'silenced' | 'not-writable' => {
  if (place.announcements) return 'not-writable';
  if (place.kind === 'town') return place.busy ? 'silenced' : 'ok';
  if (place.kind === 'whisper') return place.open ? 'ok' : 'not-writable';
  return 'ok';
};

/**
 * The name a bot's words go out under, or null for the seat's usual one. A
 * seat it holds alone is called by its nickname, else by the bot's name. In
 * a seat it shares, it speaks to the town as the seat like any head, and to
 * the other heads (the den, their thread with the Storytellers) as itself.
 * Where splits are hidden nothing but the seat's own name is ever used.
 */
export const voiceOf = (speaker: {
  kind: ChannelKind;
  shared: boolean;
  hidden: boolean;
  nickname: string | null;
  bot: string;
}): string | null => {
  const among = speaker.kind === 'den' || speaker.kind === 'storyteller';
  if (speaker.shared) return among ? speaker.bot : null;
  return speaker.nickname ?? (speaker.hidden ? null : speaker.bot);
};

/**
 * Whether a bot's words go out under its own picture rather than the seat's. It follows the name:
 * among the heads of a seat it shares, always; in a seat it holds alone, unless the Storytellers
 * gave the seat a picture of its own or the game hides who holds which seat.
 */
export const ownFace = (speaker: {
  kind: ChannelKind;
  shared: boolean;
  hidden: boolean;
  seatAvatar: boolean;
}): boolean => {
  if (speaker.shared) return speaker.kind === 'den' || speaker.kind === 'storyteller';
  return !speaker.seatAvatar && !speaker.hidden;
};

/** Where the town reads: what is typed there under a person's own name tells whose it is. */
const OPEN: (string | null)[] = [null, 'public', 'town', 'whisper'];

export type Typed = {
  /** The managed thread's kind, null for the game channel itself. */
  place: string | null;
  /** The game hides who is in which hydra. */
  hidden: boolean;
  /** The author's role in the game, when they have one and typed it themselves. */
  role: string | null;
  /** The relay said it again as a seat and took the original away. */
  relayed: boolean;
};

/**
 * Whether something typed in a game is written to its feed. Not what the
 * relay consumed: the seat's own copy of it is recorded when it arrives. Not
 * what a Player types under their own name where the town reads, in a game
 * that hides its splits: the bot removes it, and a feed would remember it.
 */
export const recordsTyped = (typed: Typed): boolean => {
  if (typed.place !== null && kindOfThread(typed.place) === null) return false;
  if (typed.relayed) return false;
  return !(typed.hidden && typed.role === 'Player' && OPEN.includes(typed.place));
};
