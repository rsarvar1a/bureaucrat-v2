export type BackpackRefusal = 'no-host' | 'self';

/**
 * Why `member` may not ask to backpack `host`, or null. `hostRole` is what
 * the host is in the game or has asked to be: they must be, or mean to be,
 * one of its Players, and somebody else.
 */
export const backpackRefusal = (
  member: bigint,
  host: bigint | null | undefined,
  hostRole: string | null | undefined,
): BackpackRefusal | null => {
  if (host == null || hostRole !== 'Player') return 'no-host';
  return host === member ? 'self' : null;
};

/** Who may send a Backpacker away: a Storyteller, or the Player they read along with, whose consent it rests on. */
export const mayDismissBackpacker = (actor: bigint, storyteller: boolean, host: bigint | null | undefined) =>
  storyteller || (host != null && host === actor);
