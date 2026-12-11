import { test, expect } from 'bun:test';
import { ApiError } from '../../../../engine/api/http';
import { avatarBody, spokenBody } from '../../../../impl/api/params';
import { ownFace, speakable, voiceOf } from '../../../../impl/discord/games/feed/rules';

const place = { kind: 'town' as const, announcements: false, busy: false, open: false };

test('a seat speaks in the town unless it is in a synchronous whisper', () => {
  expect(speakable(place)).toBe('ok');
  expect(speakable({ ...place, busy: true })).toBe('silenced');
});

test('a whisper is spoken in only while the seat is in it; being busy does not shut its threads', () => {
  expect(speakable({ ...place, kind: 'whisper' })).toBe('not-writable');
  expect(speakable({ ...place, kind: 'whisper', open: true, busy: true })).toBe('ok');
  for (const kind of ['public', 'storyteller', 'den'] as const) {
    expect(speakable({ ...place, kind, busy: true }), kind).toBe('ok');
  }
});

test('the game channel of a game whose town is a thread is not for seats', () => {
  expect(speakable({ ...place, kind: 'public', announcements: true })).toBe('not-writable');
});

const speaker = { kind: 'town' as const, shared: false, hidden: false, nickname: null, bot: 'Rook' };

test('a bot alone in a seat speaks under the nickname, else its own name', () => {
  expect(voiceOf(speaker)).toBe('Rook');
  expect(voiceOf({ ...speaker, nickname: 'The Miller' })).toBe('The Miller');
  expect(voiceOf({ ...speaker, kind: 'storyteller', nickname: 'The Miller' })).toBe('The Miller');
});

test('where splits are hidden its own name is never used', () => {
  expect(voiceOf({ ...speaker, hidden: true })).toBeNull();
  expect(voiceOf({ ...speaker, hidden: true, nickname: 'Seat 4' })).toBe('Seat 4');
});

test('in a shared seat it is the seat to the town and itself among the heads', () => {
  const head = { ...speaker, shared: true, nickname: 'Crows' };
  for (const kind of ['town', 'public', 'whisper'] as const) expect(voiceOf({ ...head, kind }), kind).toBeNull();
  for (const kind of ['den', 'storyteller'] as const) expect(voiceOf({ ...head, kind }), kind).toBe('Rook');
});

const post = (body: unknown, key: string | null = 'k1') =>
  new Request('http://bot/v1/games/g/messages', {
    method: 'POST',
    headers: key === null ? {} : { 'idempotency-key': key },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('a well-formed message is read as it was sent', async () => {
  expect(await spokenBody(post({ channel: '1312000000000000001', content: 'hello' }))).toEqual({
    channel: 1312000000000000001n,
    content: 'hello',
    replyTo: null,
    key: 'k1',
  });
  const reply = await spokenBody(
    post({ channel: '1312000000000000001', content: 'x', replyTo: '1449000000000000002' }),
  );
  expect(reply.replyTo).toBe('1449000000000000002');
});

test('a message without a key, or misshapen, is refused before the game is asked', async () => {
  const ok = { channel: '1312000000000000001', content: 'hello' };
  const bad: [unknown, string | null][] = [
    [ok, null],
    [ok, ' '],
    [ok, 'k'.repeat(201)],
    ['not json', 'k'],
    [[ok], 'k'],
    [{ ...ok, channel: 1312 }, 'k'],
    [{ ...ok, channel: 'town' }, 'k'],
    [{ ...ok, content: 5 }, 'k'],
    [{ ...ok, replyTo: 'that one' }, 'k'],
  ];
  for (const [body, key] of bad) {
    expect(spokenBody(post(body, key)), JSON.stringify([body, key])).rejects.toBeInstanceOf(ApiError);
  }
});

test('a bot wears its own picture where it speaks under its own name', () => {
  const alone = { kind: 'town' as const, shared: false, hidden: false, seatAvatar: false };
  expect(ownFace(alone)).toBe(true);
  expect(ownFace({ ...alone, seatAvatar: true })).toBe(false);
  expect(ownFace({ ...alone, hidden: true })).toBe(false);
  expect(ownFace({ ...alone, shared: true })).toBe(false);
  expect(ownFace({ ...alone, shared: true, hidden: true, seatAvatar: true, kind: 'den' })).toBe(true);
});

const avatar = (url: unknown) =>
  avatarBody(new Request('http://bot/v1/bot/avatar', { method: 'PUT', body: JSON.stringify({ url }) }));

test('an avatar is an https link or null', async () => {
  expect(await avatar('https://example.com/rook.png')).toBe('https://example.com/rook.png');
  expect(await avatar(null)).toBeNull();
  for (const bad of ['http://example.com/a.png', 'rook.png', 7, undefined, `https://example.com/${'a'.repeat(400)}`]) {
    expect(avatar(bad)).rejects.toBeInstanceOf(ApiError);
  }
});
