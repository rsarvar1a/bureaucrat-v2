import { test, expect } from 'bun:test';
import { backpackRefusal, mayDismissBackpacker } from '../../../impl/discord/games/backpack-rule';
import { carriedBackpacks } from '../../../impl/discord/games/claim';

test('a backpack needs a host who plays, or has asked to, and is somebody else', () => {
  expect(backpackRefusal(1n, 2n, 'Player')).toBeNull();
  expect(backpackRefusal(1n, null, null)).toBe('no-host');
  expect(backpackRefusal(1n, 2n, null)).toBe('no-host');
  expect(backpackRefusal(1n, 2n, 'Kibitzer')).toBe('no-host');
  expect(backpackRefusal(1n, 2n, 'Storyteller')).toBe('no-host');
  expect(backpackRefusal(1n, 2n, 'Backpacker')).toBe('no-host');
  expect(backpackRefusal(1n, 1n, 'Player')).toBe('self');
});

test('a Storyteller or the Player backpacked may send a Backpacker away, and nobody else', () => {
  expect(mayDismissBackpacker(1n, true, null)).toBe(true);
  expect(mayDismissBackpacker(1n, false, 1n)).toBe(true);
  expect(mayDismissBackpacker(1n, false, 2n)).toBe(false);
  expect(mayDismissBackpacker(1n, false, null)).toBe(false);
});

test("an entry's backpack comes into the game only when its Player does", () => {
  const signups = [
    { role: 'Backpacker', member: 10n, follows: 1n },
    { role: 'Backpacker', member: 11n, follows: 2n },
    { role: 'Backpacker', member: 12n, follows: null },
    { role: 'Kibitzer', member: 13n, follows: null },
  ];
  expect(carriedBackpacks(signups, new Set([1n])).map((s) => s.member)).toEqual([10n]);
});
