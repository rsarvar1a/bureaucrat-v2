import { createHash } from 'node:crypto';

/** How many members one seat holds, its lead included. */
export const MAX_HEADS = 5;

export type HeadRefusal =
  | 'no-seat'
  | 'empty-seat'
  | 'not-player'
  | 'already-head'
  | 'leads-hydra'
  | 'seated-midgame'
  | 'full';

export type HeadCandidate = {
  /** The seat to join: whether somebody leads it, and how many heads it has besides them. */
  seat: { led: boolean; heads: number } | null;
  role: string | null | undefined;
  /** Where the candidate stands now: a head somewhere, or seated alone, or leading a hydra of their own. */
  isHead: boolean;
  seated: boolean;
  leads: boolean;
  /** Seats have voted and whispered once the game runs, so one cannot be folded into another. */
  running: boolean;
};

/** Why a participant may not become another head of a seat, or null. */
export const headRefusal = (c: HeadCandidate): HeadRefusal | null => {
  if (!c.seat) return 'no-seat';
  if (!c.seat.led) return 'empty-seat';
  if (c.role !== 'Player') return 'not-player';
  if (c.isHead) return 'already-head';
  if (c.leads) return 'leads-hydra';
  if (c.seated && c.running) return 'seated-midgame';
  if (c.seat.heads + 2 > MAX_HEADS) return 'full';
  return null;
};

/**
 * Whether a member is kept from acting for their seat: only where the game
 * gives a hydra's say to its lead, and only its other heads. Reading, and
 * speaking as the hydra, are nobody's to lose.
 */
export const barredFromActing = (authority: 'any' | 'lead', isHead: boolean): boolean => authority === 'lead' && isHead;

export type HydraModes = {
  voice: 'separable' | 'conjoined';
  relay: 'in-place' | 'den';
  splits: 'known' | 'hidden';
};

/**
 * The settings as they take effect. Hidden splits need the rest: a head who
 * spoke as themselves, or whose message showed before it was replaced (and
 * whose typing showed either way), would be tied to their hydra at once.
 */
export const hydraModes = (settings: {
  hydraVoice: HydraModes['voice'];
  hydraRelay: HydraModes['relay'];
  hydraSplits: HydraModes['splits'];
}): HydraModes =>
  settings.hydraSplits === 'hidden'
    ? { voice: 'conjoined', relay: 'den', splits: 'hidden' }
    : { voice: settings.hydraVoice, relay: settings.hydraRelay, splits: 'known' };

/** Whether the town talks in a thread of its own (`hydra/town.ts`): a choice only a game that hides its splits has. */
export const townThreads = (settings: { hydraSplits: 'known' | 'hidden'; hydraTown: boolean }): boolean =>
  settings.hydraSplits === 'hidden' && settings.hydraTown;

/**
 * Whether a head may not write in the game channel itself. Where a hydra
 * speaks from its den, nothing a head types in town is ever said, and merely
 * starting to type there shows the town who is typing; so while the game
 * runs the channel is read-only to them. Threads stay open: the den, the ST
 * thread and a booth are threads of that channel. `head` is anyone the bot
 * speaks for (`speaksAsSeat`).
 */
export const mutedInTown = (modes: Pick<HydraModes, 'voice' | 'relay'>, head: boolean, running: boolean): boolean =>
  running && head && modes.voice === 'conjoined' && modes.relay === 'den';

/**
 * Whether the game channel is shut to the Players role as a whole
 * (`playersOverwrite`): while a game that hides its splits runs, every Player
 * is spoken for, so none of them has anything to type in town or a thread
 * to open there. A message typed anyway has to be deleted after the fact,
 * and enough of them at once outrun the deleting and are read meanwhile.
 */
export const townClosed = (splits: HydraModes['splits'], running: boolean): boolean => running && splits === 'hidden';

/**
 * Whether the bot speaks for whoever holds a seat: a shared seat always, and
 * every seat in a game that hides its splits. There a member who plays alone
 * is a hydra of one, with a name, a den and a booth like any other, since
 * telling who is in a hydra from who is not is the first half of telling who
 * is in which.
 */
export const speaksAsSeat = (shared: boolean, splits: HydraModes['splits']): boolean => shared || splits === 'hidden';

/** What a seat with no name of its own is called once it has to have one. */
export const seatPersona = (seat: number): string => `Seat ${seat}`;

/** How a hydra is written for somebody: its heads are named unless splits are hidden and the reader is of the town. */
export const showFor = (splits: HydraModes['splits'], watches: boolean): 'names' | 'mask' =>
  splits === 'hidden' && !watches ? 'mask' : 'names';

export type Called = { nickname: string | null; lead: bigint | null; heads: bigint[] };

/** What a hydra is called when its seat has no nickname yet. */
export const HYDRA = 'Hydra';

/**
 * What a seat is called in a line of text. One member alone reads as they
 * always have; a hydra goes by its name, with its heads after it unless the
 * mask is on. `name` writes a member; `empty` is what an empty seat is called.
 */
export const seatCalled = (
  seat: Called,
  name: (member: bigint) => string,
  show: 'names' | 'mask' = 'names',
  empty = 'Empty seat',
): string => {
  if (seat.lead === null) return `**${seat.nickname ?? empty}**`;
  // Behind the mask a seat played alone is a hydra of one: who plays it is not told either.
  if (seat.heads.length === 0 && show === 'mask') return `**${seat.nickname ?? HYDRA}**`;
  if (seat.heads.length === 0) return `${name(seat.lead)}${seat.nickname ? ` (${seat.nickname})` : ''}`;

  const called = `**${seat.nickname ?? HYDRA}**`;
  return show === 'mask' ? called : `${called} (${[seat.lead, ...seat.heads].map(name).join(', ')})`;
};

/** The same without markup, for a select's label or a thread's name. */
export const seatCalledPlain = (seat: Called, name: (member: bigint) => string, empty = 'Empty seat'): string => {
  if (seat.nickname) return seat.nickname;
  if (seat.lead === null) return empty;
  return seat.heads.length === 0 ? name(seat.lead) : [seat.lead, ...seat.heads].map(name).join(' + ');
};

/**
 * The picture a hydra speaks under: the one a Storyteller gave it, else an
 * identicon of its own, so two hydras without one are still told apart at a
 * glance. Drawn by Gravatar from a hash of the seat's id (`f=y` asks for the
 * drawing whatever the hash); the same seat always gets the same one.
 */
export const hydraAvatar = (seat: { id: string; avatar: string | null }): string =>
  seat.avatar ??
  `https://gravatar.com/avatar/${createHash('sha256').update(seat.id).digest('hex')}.png?d=identicon&f=y&s=256`;
