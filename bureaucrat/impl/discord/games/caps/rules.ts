/**
 * Post caps, decided: pure, so every case is tested. A cap is on a seat's
 * public messages in one phase: one number, which a day and a night are each
 * held to on their own. Nothing here knows who holds the seat or how it speaks: a member
 * typing, a hydra's webhook and a bot's request are all a seat's message by
 * the time they are counted (`count.ts`), which is what lets any later way of
 * holding a seat be capped without a rule of its own.
 */

export type CapMode = 'off' | 'soft' | 'hard';

export type CapSettings = { postCapMode: CapMode; postCap: number | null };

export const CAP_MODES: readonly CapMode[] = ['off', 'soft', 'hard'];

export const nextCapMode = (mode: CapMode): CapMode => CAP_MODES[(CAP_MODES.indexOf(mode) + 1) % CAP_MODES.length]!;

/** Whether the game counts at all. With caps on and no number given, messages are still counted, for `/caps`. */
export const counting = (settings: Pick<CapSettings, 'postCapMode'>): boolean => settings.postCapMode !== 'off';

/** The cap on each phase; null when caps are off or no number is set. */
export const capOf = (settings: CapSettings): number | null =>
  settings.postCapMode === 'off' ? null : settings.postCap;

/** The count a hard cap stops at: the statement that counts refuses the message that would pass it. */
export const limitOf = (settings: CapSettings): number | null =>
  settings.postCapMode === 'hard' ? capOf(settings) : null;

/** The most an `integer` column holds, which is the only bound on what may be typed for a cap or a snooze. */
const INT_MAX = 2_147_483_647;

/** A count of messages as typed: any whole number the column can hold, however silly; null otherwise. */
const countFrom = (input: string): number | null => {
  const given = input.trim();
  if (!/^\d+$/.test(given)) return null;
  const n = Number(given);
  return n <= INT_MAX ? n : null;
};

/** What a Storyteller typed for the cap: a number of messages, or nothing for no cap; `ok` false is neither. */
export const capFrom = (input: string): { ok: true; cap: number | null } | { ok: false } => {
  if (input.trim() === '') return { ok: true, cap: null };
  const cap = countFrom(input);
  return cap === null ? { ok: false } : { ok: true, cap };
};

export type Place = {
  /** The kind of the managed thread it was said in; null in the game channel or a thread the record does not know. */
  kind: string | null;
  type: 'channel' | 'public-thread' | 'private-thread';
};

/** The managed threads the town reads: its public threads, and its own thread where it talks in one. */
const PUBLIC_KINDS = ['public', 'town'];

/**
 * Whether a message there is a public one: the town square (the game channel,
 * or the town's thread) and every public thread. A thread somebody opened by
 * hand under the game channel counts when it is public. A whisper, a thread
 * with the Storytellers, a den and a booth never do: a booth's words are
 * counted where the bot says them.
 */
export const countedPlace = (place: Place): boolean =>
  place.kind !== null ? PUBLIC_KINDS.includes(place.kind) : place.type !== 'private-thread';

export type Tally = { count: number; cap: number | null; quietUntil: number };

export const overBy = (tally: Pick<Tally, 'count' | 'cap'>): number =>
  tally.cap === null ? 0 : Math.max(0, tally.count - tally.cap);

/** Whether a soft cap warns for the message just counted: over the cap, and not snoozed past it. */
export const warns = (tally: Tally): boolean => overBy(tally) > 0 && tally.count >= tally.quietUntil;

/** What was written in the Snooze modal, as a number of messages; null when it is not one. */
export const snoozeOf = countFrom;

/**
 * What became of a seat's message when it was put to the count. `uncounted`
 * is everything the caps do not concern: they are off, the game is between
 * phases, or the place is not a public one.
 */
export type Claim =
  | { counted: false }
  | { counted: true; allowed: false; seat: string; phase: string; cap: number }
  | {
      counted: true;
      allowed: true;
      seat: string;
      phase: string;
      mode: 'soft' | 'hard';
      cap: number | null;
      count: number;
      quietUntil: number;
    };

export const UNCOUNTED: Claim = { counted: false };

export type Telling =
  | { kind: 'over'; count: number; cap: number }
  | { kind: 'reached'; cap: number }
  | { kind: 'removed'; cap: number };

/** What, if anything, a seat is told after a claim: a soft cap's warning, or a hard cap met or passed. */
export const tellingOf = (claim: Claim): Telling | null => {
  if (!claim.counted) return null;
  if (!claim.allowed) return { kind: 'removed', cap: claim.cap };
  if (claim.cap === null) return null;
  if (claim.mode === 'hard') return claim.count === claim.cap ? { kind: 'reached', cap: claim.cap } : null;
  return warns(claim) ? { kind: 'over', count: claim.count, cap: claim.cap } : null;
};
