import { test, expect } from 'bun:test';
import {
  destinationsOf,
  expandPings,
  hasPings,
  quoteLine,
  tallyReactions,
  withReactions,
  relayChunks,
  relayDecision,
  replyTarget,
  silencedThere,
  type Typed,
} from '../../../impl/discord/games/hydra/relay-rule';

const typed: Typed = {
  automated: false,
  running: true,
  voice: 'conjoined',
  relay: 'in-place',
  hydra: true,
  hidden: false,
  where: 'game',
  repliesToPrompt: false,
};

test("a head's message in a conjoined game is replaced where it was typed", () => {
  expect(relayDecision(typed)).toBe('in-place');
});

test('nothing is relayed unless the game runs, its hydras speak as one, and a head of one typed it', () => {
  expect(relayDecision({ ...typed, running: false })).toBe('ignore');
  expect(relayDecision({ ...typed, voice: 'separable' })).toBe('ignore');
  expect(relayDecision({ ...typed, hydra: false })).toBe('ignore');
});

test("a bot's or a webhook's message is never relayed, whatever else holds", () => {
  for (const where of ['game', 'den'] as const) {
    expect(relayDecision({ ...typed, automated: true, where, repliesToPrompt: true })).toBe('ignore');
  }
});

test("a hydra's own thread is private: only a reply to a prompt is said aloud, in either relay", () => {
  for (const relay of ['in-place', 'den'] as const) {
    expect(relayDecision({ ...typed, relay, where: 'den' })).toBe('ignore');
    expect(relayDecision({ ...typed, relay, where: 'den', repliesToPrompt: true })).toBe('mouthpiece');
  }
});

test('with the den relay nothing typed elsewhere is touched', () => {
  expect(relayDecision({ ...typed, relay: 'den' })).toBe('ignore');
  // A reply to a prompt only counts in the den.
  expect(relayDecision({ ...typed, relay: 'den', repliesToPrompt: true })).toBe('ignore');
});

test('a whispering seat is kept out of the game channel, not its threads', () => {
  expect(silencedThere(true, true)).toBe(true);
  expect(silencedThere(true, false)).toBe(false);
  expect(silencedThere(false, true)).toBe(false);
});

test('a hydra may speak in the town square, the public threads and its own whispers', () => {
  const found = destinationsOf(1n, [{ thread: 2n, tag: 'Nominations' }], [{ thread: 3n, label: 'Ann' }]);
  expect(found.map((d) => [d.kind, d.channel, d.label])).toEqual([
    ['town', 1n, 'Town square'],
    ['public', 2n, 'Nominations'],
    ['whisper', 3n, 'Ann'],
  ]);
});

test('a reply is carried as a short linked quote on one line', () => {
  expect(quoteLine('Ann', 'I am\nthe  Chef', 'https://x')).toBe('-# ↩ [Ann](https://x): I am the Chef');
  expect(quoteLine('Ann', '', 'https://x')).toBe('-# ↩ [Ann](https://x)');
  expect(quoteLine('Ann', 'hi', null)).toBe('-# ↩ **Ann**: hi');
  expect(quoteLine('Ann', 'a'.repeat(200), 'https://x').length).toBeLessThan(120);
  expect(quoteLine('Ann', 'see [this](http://y)', 'https://x')).not.toContain('[this]');
});

test('what is said is cut to what one message holds, the quote first', () => {
  expect(relayChunks('hello', null)).toEqual(['hello']);
  expect(relayChunks('hello', '-# q')).toEqual(['-# q\nhello']);
  const long = relayChunks('a'.repeat(3990), '-# q');
  expect(long.map((c) => c.length)).toEqual([2000, 1995]);
});

test("a hydra's side of a whisper is all said to the other side", () => {
  expect(relayDecision({ ...typed, where: 'booth' })).toBe('booth');
  expect(relayDecision({ ...typed, relay: 'den', hidden: true, where: 'booth' })).toBe('booth');
  expect(relayDecision({ ...typed, hydra: false, where: 'booth' })).toBe('ignore');
});

test('where splits are hidden, what a head types among the town is taken away, never replaced', () => {
  for (const relay of ['in-place', 'den'] as const) {
    expect(relayDecision({ ...typed, relay, hidden: true })).toBe('remove');
  }
  expect(relayDecision({ ...typed, hidden: true, where: 'den' })).toBe('ignore');
  expect(relayDecision({ ...typed, hidden: true, hydra: false })).toBe('ignore');
});

test('a message to answer is named by its link, which says where it is, or by its id alone', () => {
  const id = '1234567890123456789';
  expect(replyTarget(id)).toEqual({ channel: null, message: id });
  expect(replyTarget(` https://discord.com/channels/111111111111111111/222222222222222222/${id} `)).toEqual({
    channel: '222222222222222222',
    message: id,
  });
  expect(replyTarget(`<https://ptb.discord.com/channels/111111111111111111/222222222222222222/${id}>`)).toEqual({
    channel: '222222222222222222',
    message: id,
  });
  for (const not of [
    '',
    'hello',
    '123',
    `https://example.com/channels/1/2/${id}`,
    `https://discord.com/channels/@me/${id}`,
  ]) {
    expect(replyTarget(not)).toBeNull();
  }
});

test('reaction lines sit beneath the words and are replaced, never stacked', () => {
  const tally = tallyReactions([
    { emoji: '👍', name: 'Red' },
    { emoji: '❤️', name: 'Blue' },
    { emoji: '👍', name: 'Blue' },
  ]);
  expect(tally).toEqual([
    { emoji: '👍', names: ['Red', 'Blue'] },
    { emoji: '❤️', names: ['Blue'] },
  ]);

  const once = withReactions('-# a note\nhello', tally);
  expect(once.split('\n')).toHaveLength(3);
  expect(once).toContain('👍 (Red, Blue); ❤️ (Blue)');
  expect(withReactions(once, tally)).toBe(once);
  expect(withReactions(once, [])).toBe('-# a note\nhello');
  expect(withReactions('', tally).startsWith('-# ')).toBe(true);

  // A custom emoji is long to write but short to read, so it does not force a new line; a crowd does.
  const custom = [1, 2, 3].map((n) => ({ emoji: `<:some_long_name:12345678901234567${n}>`, names: ['Red'] }));
  expect(withReactions('hi', custom).split('\n')).toHaveLength(2);
  const crowd = [1, 2, 3, 4].map((n) => ({ emoji: '👍', names: [`A hydra with a long name ${n}`, 'Another one'] }));
  expect(withReactions('hi', crowd).split('\n').length).toBeGreaterThan(2);
});

test('a ping is a seat number or st behind a bang, at the start of a word', () => {
  const write = (target: number | 'st') => (target === 'st' ? '@STs' : target === 99 ? null : `[${target}]`);

  expect(expandPings('!3 and !12, also (!st) !ST', write)).toEqual({
    content: '[3] and [12], also (@STs) @STs',
    seats: [3, 12],
  });
  expect(expandPings('!3 !3', write).seats).toEqual([3]);
  expect(expandPings('!storyteller !Storytellers', write).content).toBe('@STs @STs');
  // No such seat: left as typed, and nobody pinged.
  expect(expandPings('!99', write)).toEqual({ content: '!99', seats: [] });
  for (const plain of ['wow!12', '!!', '!123', '!stop', '!storytelling', '!3rd', 'a!st', '! 3']) {
    expect(expandPings(plain, write).content).toBe(plain);
    expect(hasPings(plain)).toBe(false);
  }
  expect(hasPings('hello\n!4')).toBe(true);
});
