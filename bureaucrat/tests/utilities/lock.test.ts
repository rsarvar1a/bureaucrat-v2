import { expect, test } from 'bun:test';
import { withLock, withLocks } from '../../utilities/lock';

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

test('holders of one key run one at a time, in order', async () => {
  const log: string[] = [];
  const job = (name: string) =>
    withLock('k', async () => {
      log.push(`${name} in`);
      await tick();
      log.push(`${name} out`);
      return name;
    });
  expect(await Promise.all([job('a'), job('b'), job('c')])).toEqual(['a', 'b', 'c']);
  expect(log).toEqual(['a in', 'a out', 'b in', 'b out', 'c in', 'c out']);
});

test('different keys do not wait for each other', async () => {
  const log: string[] = [];
  const job = (key: string) =>
    withLock(key, async () => {
      log.push(`${key} in`);
      await tick();
      log.push(`${key} out`);
    });
  await Promise.all([job('x'), job('y')]);
  expect(log.slice(0, 2)).toEqual(['x in', 'y in']);
});

test('a holder that throws releases the key', async () => {
  await expect(withLock('t', async () => Promise.reject(new Error('no')))).rejects.toThrow('no');
  expect(await withLock('t', async () => 'next')).toBe('next');
});

test('holders of overlapping sets of keys never run together, whatever order they name them in', async () => {
  const running = new Set<string>();
  const order: string[] = [];
  const hold = (name: string, keys: string[]) =>
    withLocks(keys, async () => {
      for (const key of keys) {
        expect(running.has(key)).toBe(false);
        running.add(key);
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
      order.push(name);
      for (const key of keys) running.delete(key);
    });
  // Two neighbours asking each other at once name the same pair in opposite orders.
  await Promise.all([hold('a asks b', ['a', 'b']), hold('b asks a', ['b', 'a']), hold('c asks d', ['c', 'd'])]);
  expect(order.slice().sort()).toEqual(['a asks b', 'b asks a', 'c asks d']);
  expect(await withLocks([], async () => 'nothing to hold')).toBe('nothing to hold');
});
