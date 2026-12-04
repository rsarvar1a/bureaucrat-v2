import { test, expect } from 'bun:test';
import { PermissionFlagsBits as F } from 'discord.js';
import { memberOverwrite } from '../../../../impl/discord/games/member-overwrite-rule';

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

test('a Backpacker reads and does nothing else', () => {
  const voice =
    F.SendMessages | F.SendMessagesInThreads | F.AddReactions | F.CreatePublicThreads | F.CreatePrivateThreads;
  expect(memberOverwrite(false, false, true)).toEqual({ allow: 0n, deny: voice });
  expect(memberOverwrite(false, true, true)).toEqual({ allow: 0n, deny: voice | F.ManageThreads | F.PinMessages });
  // Muted wins over a whisper's thread voice, should the two ever meet.
  expect(memberOverwrite(true, false, true)).toEqual({ allow: 0n, deny: voice });
});
