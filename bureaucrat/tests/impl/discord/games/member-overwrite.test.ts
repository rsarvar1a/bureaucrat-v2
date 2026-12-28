import { test, expect } from 'bun:test';
import { PermissionFlagsBits as F } from 'discord.js';
import {
  PLAYERS_GOVERNED,
  memberOverwrite,
  playersOverwrite,
} from '../../../../impl/discord/games/member-overwrite-rule';
import { townClosed } from '../../../../impl/discord/games/hydra/rules';

test('no reason, no overwrite', () => {
  expect(memberOverwrite(false, false)).toBeNull();
});

test('a whisper silences town and leaves the threads open', () => {
  expect(memberOverwrite(true, false)).toEqual({ allow: F.SendMessagesInThreads, deny: F.SendMessages });
});

test('a playing Moderator loses Manage Threads and Pin Messages, and keeps their voice', () => {
  expect(memberOverwrite(false, true)).toEqual({ allow: 0n, deny: F.ManageThreads | F.PinMessages });
});

test('both at once, neither undoing the other', () => {
  expect(memberOverwrite(true, true)).toEqual({
    allow: F.SendMessagesInThreads,
    deny: F.SendMessages | F.ManageThreads | F.PinMessages,
  });
});

test('the town is closed to the Players role only while a game that hides its splits runs', () => {
  expect(townClosed('hidden', true)).toBe(true);
  expect(townClosed('hidden', false)).toBe(false);
  expect(townClosed('known', true)).toBe(false);
});

test('a closed town leaves the Players role its threads and nothing else to write in', () => {
  expect(playersOverwrite(true)).toEqual({
    allow: F.SendMessagesInThreads,
    deny: F.SendMessages | F.CreatePublicThreads | F.CreatePrivateThreads,
  });
});

test('an open town says nothing of them, and the role is never given a bit outside those it governs', () => {
  expect(playersOverwrite(false)).toEqual({ allow: 0n, deny: 0n });
  for (const closed of [true, false]) {
    const { allow, deny } = playersOverwrite(closed);
    expect((allow | deny) & ~PLAYERS_GOVERNED).toBe(0n);
  }
});
