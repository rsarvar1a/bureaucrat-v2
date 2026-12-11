/**
 * At most `max` takes per key in any `windowMs`. `take` answers null when
 * the take is allowed and counted, or how many seconds until one would be.
 * In-process and forgetful across restarts, which errs towards allowing.
 */
export const createLimiter = (max: number, windowMs: number, now: () => number = Date.now) => {
  const taken = new Map<string, number[]>();

  const take = (key: string): number | null => {
    const at = now();
    const recent = (taken.get(key) ?? []).filter((t) => at - t < windowMs);
    if (recent.length >= max) {
      taken.set(key, recent);
      return Math.max(1, Math.ceil((recent[0]! + windowMs - at) / 1000));
    }
    recent.push(at);
    taken.set(key, recent);
    return null;
  };

  return { take };
};
