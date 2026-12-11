type Waiter = { holder: string; release: () => void };

/**
 * Held requests waiting on a topic. `hold` resolves when the topic is woken,
 * when the time runs out, when the request is abandoned, or when the same
 * holder asks again: one holder waits once per topic, so a client that
 * reconnects does not leave its old request hanging. In-process, like the bot.
 *
 * A caller reads `stamp` before it looks for what it is waiting on and hands
 * it to `hold`, which returns at once if the topic was woken in between:
 * otherwise something arriving between the look and the wait would go unseen
 * until the time ran out.
 */
export const createWaiters = () => {
  const waiting = new Map<string, Set<Waiter>>();
  const stamps = new Map<string, number>();

  const stamp = (topic: string): number => stamps.get(topic) ?? 0;

  const hold = (topic: string, holder: string, ms: number, seen: number, signal?: AbortSignal): Promise<void> =>
    new Promise((resolve) => {
      if (stamp(topic) !== seen || signal?.aborted) return resolve();
      const held = waiting.get(topic) ?? new Set<Waiter>();
      waiting.set(topic, held);
      for (const earlier of [...held]) if (earlier.holder === holder) earlier.release();

      const waiter: Waiter = {
        holder,
        release: () => {
          clearTimeout(timer);
          held.delete(waiter);
          if (held.size === 0 && waiting.get(topic) === held) waiting.delete(topic);
          resolve();
        },
      };
      const timer = setTimeout(waiter.release, ms);
      signal?.addEventListener('abort', waiter.release, { once: true });
      held.add(waiter);
    });

  const wake = (topic: string): void => {
    stamps.set(topic, stamp(topic) + 1);
    for (const waiter of [...(waiting.get(topic) ?? [])]) waiter.release();
  };

  return { hold, wake, stamp, held: (topic: string) => waiting.get(topic)?.size ?? 0 };
};
