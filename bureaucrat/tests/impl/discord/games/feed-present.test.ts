import { test, expect } from 'bun:test';
import type { FeedRow } from '../../../../drizzle/feed';
import { authorOf, present, type Cast } from '../../../../impl/discord/games/feed/present';
import { kindOfThread, recordsTyped } from '../../../../impl/discord/games/feed/rules';
import type { Said } from '../../../../impl/discord/games/feed/text';

const cast: Cast = {
  seat: 's7',
  members: new Map([
    ['100', { role: 'Player', seat: 's1', number: 1 }],
    ['101', { role: 'Player', seat: 's1', number: 1 }],
    ['200', { role: 'Storyteller', seat: null, number: null }],
    ['300', { role: 'Kibitzer', seat: null, number: null }],
    ['400', { role: 'Player', seat: null, number: null }],
    ['700', { role: 'Player', seat: 's7', number: 7 }],
  ]),
  roles: new Map([
    ['900', 'players'],
    ['901', 'storytellers'],
  ]),
  seats: new Map([
    ['s1', { number: 1, nickname: 'Crows' }],
    ['s7', { number: 7, nickname: 'Rook' }],
  ]),
  proxied: new Map([
    ['m-own', 's7'],
    ['555', 's7'],
    ['m-crows', 's1'],
  ]),
};

const said = (patch: Partial<Said>): Said => ({
  author: '100',
  webhook: false,
  own: false,
  name: 'Ann',
  content: 'hello',
  replyTo: null,
  attachments: [],
  ...patch,
});

test('a player is their seat, a head of a hydra the same seat as its lead', () => {
  expect(authorOf(cast, 'm1', said({}))).toEqual({ kind: 'seat', seat: 's1', number: 1, name: 'Ann', self: false });
  expect(authorOf(cast, 'm2', said({ author: '101', name: 'Ben' })).seat).toBe('s1');
});

test('the others are named by what they are in the game', () => {
  expect(authorOf(cast, 'm', said({ author: '200' })).kind).toBe('storyteller');
  expect(authorOf(cast, 'm', said({ author: '300' })).kind).toBe('kibitzer');
  expect(authorOf(cast, 'm', said({ author: '400' })).kind).toBe('other');
  expect(authorOf(cast, 'm', said({ author: '999' })).kind).toBe('other');
  expect(authorOf(cast, 'm', said({ own: true, name: 'Bureaucrat' })).kind).toBe('bureaucrat');
});

test("a seat's words through the webhook are the seat's, and the reader's own are marked", () => {
  const crows = authorOf(cast, 'm-crows', said({ author: null, webhook: true, name: 'Crows' }));
  expect(crows).toEqual({ kind: 'seat', seat: 's1', number: 1, name: 'Crows', self: false });
  expect(authorOf(cast, 'm-own', said({ author: null, webhook: true, name: 'Rook' })).self).toBe(true);
});

test('a webhook message the record does not hold is matched by the name it was said under', () => {
  expect(authorOf(cast, 'm-part', said({ author: null, webhook: true, name: 'Crows' })).seat).toBe('s1');
  expect(authorOf(cast, 'm-x', said({ author: null, webhook: true, name: 'Somebody' })).kind).toBe('other');
});

test('a reply to what the reader said is addressed to it, and no other reply is', () => {
  const row = (message: bigint, replyTo: string | null) => ({
    seq: message,
    game: 'g',
    kind: 'message.created',
    origin: 'player' as const,
    channel: 5n,
    audience: null,
    message,
    payload: said({ replyTo }),
    createdAt: new Date(0),
  });
  const [toMe, toThem, plain] = present(cast, [row(1n, 'm-own'), row(2n, 'm-crows'), row(3n, null)]);
  expect(toMe!.data['addressed']).toBe(true);
  expect(toThem!.data['addressed']).toBe(false);
  expect(plain!.data['addressed']).toBe(false);
  expect(toMe).toMatchObject({ seq: '1', channel: '5', origin: 'player', at: '1970-01-01T00:00:00.000Z' });
});

test('what a seat reads of its threads, and never a booth', () => {
  expect(kindOfThread('ST thread')).toBe('storyteller');
  expect(kindOfThread('whisper')).toBe('whisper');
  expect(kindOfThread('den')).toBe('den');
  for (const kind of ['booth', 'storyteller', 'config', 'kibitz', 'reveal', 'reactions']) {
    expect(kindOfThread(kind), kind).toBeNull();
  }
});

test('what is typed is recorded, except what the relay took and what would name a hidden head', () => {
  const typed = { place: null, hidden: false, role: 'Player', relayed: false };
  expect(recordsTyped(typed)).toBe(true);
  expect(recordsTyped({ ...typed, relayed: true })).toBe(false);
  expect(recordsTyped({ ...typed, place: 'kibitz' })).toBe(false);

  for (const place of [null, 'public', 'town', 'whisper']) {
    expect(recordsTyped({ ...typed, hidden: true, place }), String(place)).toBe(false);
    expect(recordsTyped({ ...typed, hidden: true, place, role: 'Storyteller' }), String(place)).toBe(true);
  }
  // Among its own heads and with the Storytellers, a head is known anyway.
  expect(recordsTyped({ ...typed, hidden: true, place: 'den' })).toBe(true);
  expect(recordsTyped({ ...typed, hidden: true, place: 'ST thread' })).toBe(true);
});

const shown = (content: string, patch: Partial<Said> = {}) =>
  present(cast, [
    {
      seq: 1n,
      game: 'g',
      kind: 'message.created',
      origin: 'player',
      channel: 5n,
      audience: null,
      message: 9n,
      payload: said({ content, ...patch }),
      createdAt: new Date(0),
    },
  ])[0]!.data;

test('mentions become seats and parts a program can read, and are listed', () => {
  const data = shown('<@100> and <@!200> with <@999>, <@&900> see <#55> <:imp:123> <a:spin:9>');
  expect(data['content']).toBe('@seat:1 and @storyteller with @someone, @players see <#55> :imp: :spin:');
  expect(data['mentions']).toEqual({ seats: ['s1'], roles: ['players'] });
});

test('a ping of the reader’s seat, or of every player, addresses it', () => {
  expect(shown('<@700> wake up')['addressed']).toBe(true);
  expect(shown('<@&900> nominations are open')['addressed']).toBe(true);
  expect(shown('<@100> wake up')['addressed']).toBe(false);
  expect(shown('<@&901> help')['addressed']).toBe(false);
});

test('a relayed reply gives up its quote line as the message it answers', () => {
  const quote = '-# ↩ [Rohan](https://discord.com/channels/1/2/555): welcome to the game\nthanks!';
  const data = shown(quote, { webhook: true, author: null });
  expect(data['content']).toBe('thanks!');
  expect(data['replyTo']).toBe('555');
  expect(data['addressed']).toBe(true);

  expect(shown('-# ↩ **Crows**: hm\nok', { webhook: true, author: null })).toMatchObject({
    content: 'ok',
    replyTo: null,
  });
  expect(shown('-# not a quote\nok')['content']).toBe('-# not a quote\nok');
});

test('what Bureaucrat posts as itself is a notice, not a message, and addresses nobody', () => {
  const row = {
    seq: 1n,
    game: 'g',
    kind: 'message.created',
    origin: 'game' as const,
    channel: 5n,
    audience: null,
    message: 9n,
    payload: said({ own: true, name: 'Bureaucrat', content: '<@&900> nominations are open!' }),
    createdAt: new Date(0),
  };
  const [posted, removed] = present(cast, [row, { ...row, seq: 2n, kind: 'message.deleted', payload: {} }]);
  expect(posted!.kind).toBe('notice.posted');
  expect(posted!.data).toEqual({
    message: '9',
    content: '@players nominations are open!',
    attachments: [],
    mentions: { seats: [], roles: ['players'] },
    emoji: [],
  });
  expect(removed).toMatchObject({ kind: 'notice.removed', data: { message: '9' } });
});

test('a bare !7 addresses seat 7, and so does one a seat said through the bot', () => {
  const pinging: Cast = { ...cast, numbers: new Map([[7, cast.seat!]]), pings: new Map([['12', [7]]]) };
  const row = (message: bigint, payload: Said): FeedRow => ({
    seq: message,
    game: 'g',
    kind: 'message.created',
    origin: 'player',
    channel: 1n,
    audience: null,
    message,
    payload,
    createdAt: new Date(0),
  });
  const [typed, relayed, plain] = present(pinging, [
    row(11n, said({ content: '!7 thoughts? (!st too, not !99)' })),
    row(12n, said({ webhook: true, author: null, name: 'Crows', content: '**Rook** thoughts?' })),
    row(13n, said({ content: 'seat 7 is quiet' })),
  ]);
  expect(typed!.data['content']).toBe('@seat:7 thoughts? (@storytellers too, not !99)');
  expect(typed!.data['mentions']).toEqual({ seats: [cast.seat!], roles: ['storytellers'] });
  expect(typed!.data['addressed']).toBe(true);
  expect(relayed!.data['content']).toBe('**Rook** thoughts?');
  expect(relayed!.data['addressed']).toBe(true);
  expect(plain!.data['addressed']).toBe(false);
});
