import { test, expect } from 'bun:test';
import { ApiError } from '../../../../engine/api/http';
import { answerBody, promotionBody, whisperBody } from '../../../../impl/api/params';
import { changes, liveWhispers, marksOf, type WhisperMark } from '../../../../impl/discord/games/feed/marks';

type Member = WhisperMark['members'][number];
const member = (seat: string, patch: Partial<Member> = {}): Member => ({
  seat,
  accepted: null,
  ended: false,
  promote: null,
  cost: 1,
  ...patch,
});

const whisper = (patch: Partial<WhisperMark> = {}): WhisperMark => ({
  whisper: 'w1',
  state: 'pending',
  async: false,
  free: false,
  promoting: false,
  from: 's1',
  channel: null,
  members: [member('s1', { accepted: true }), member('s2')],
  audience: ['p1', 'p2'],
  ...patch,
});

const game = (whispers: WhisperMark[]) =>
  marksOf({
    state: 'running',
    phase: { kind: 'day', on: 2 },
    nominations: null,
    published: null,
    ballots: [],
    whispers,
    bots: { p2: { participant: 'p2', seat: 's2', number: 2, lead: true, heads: [] } },
  });

const told = (before: WhisperMark[], after: WhisperMark[]) => changes(game(before), game(after)).events;

const open = whisper({
  state: 'accepted',
  channel: '1319',
  members: [member('s1', { accepted: true }), member('s2', { accepted: true })],
});

test('an invitation is told to its members alone, with what it costs each', () => {
  expect(told([], [whisper()])).toEqual([
    {
      kind: 'whisper.invited',
      audience: ['p1', 'p2'],
      payload: {
        whisper: 'w1',
        from: 's1',
        members: ['s1', 's2'],
        async: false,
        costs: [
          { seat: 's1', cost: 1 },
          { seat: 's2', cost: 1 },
        ],
      },
    },
  ]);
});

test('an invitation accepted opens; a free whisper opens with no invitation', () => {
  const opened = { whisper: 'w1', channel: '1319', members: ['s1', 's2'], async: false, free: false };
  expect(told([whisper()], [open]).map((e) => [e.kind, e.payload])).toEqual([['whisper.opened', opened]]);
  expect(told([], [{ ...open, free: true }]).map((e) => e.kind)).toEqual(['whisper.opened']);
});

test('in a group, each yes before the last is told', () => {
  const three = whisper({ members: [member('s1', { accepted: true }), member('s2'), member('s3')] });
  const one = whisper({ members: [member('s1', { accepted: true }), member('s2', { accepted: true }), member('s3')] });
  expect(told([three], [one]).map((e) => [e.kind, e.payload])).toEqual([
    ['whisper.answered', { whisper: 'w1', seat: 's2', accept: true }],
  ]);
});

test('a no names who said it', () => {
  const declined = whisper({
    state: 'declined',
    members: [member('s1', { accepted: true }), member('s2', { accepted: false })],
  });
  expect(told([whisper()], [declined]).map((e) => [e.kind, e.payload])).toEqual([
    ['whisper.declined', { whisper: 'w1', by: 's2' }],
  ]);
});

test('an end says whether the whisper ever opened, and is told once', () => {
  const ended = { ...open, state: 'ended' as const };
  expect(told([open], [ended]).map((e) => [e.kind, e.payload])).toEqual([
    ['whisper.ended', { whisper: 'w1', opened: true }],
  ]);
  expect(told([whisper()], [whisper({ state: 'ended' })])[0]!.payload).toEqual({ whisper: 'w1', opened: false });
  expect(told([ended], [ended])).toEqual([]);
  expect(told([ended], [])).toEqual([]);
});

test('one member leaving a group, and the thread it carries on in', () => {
  const group = { ...open, members: [...open.members, member('s3', { accepted: true })] };
  const after = {
    ...group,
    channel: '1400',
    members: [group.members[0]!, group.members[1]!, member('s3', { accepted: true, ended: true })],
  };
  expect(told([group], [after]).map((e) => [e.kind, e.payload])).toEqual([
    ['whisper.left', { whisper: 'w1', seat: 's3' }],
    ['whisper.moved', { whisper: 'w1', channel: '1400' }],
  ]);
});

test('a promotion asked, declined and accepted', () => {
  const asked = {
    ...open,
    promoting: true,
    members: [member('s1', { accepted: true, promote: true }), open.members[1]!],
  };
  expect(told([open], [asked]).map((e) => e.payload)).toEqual([{ whisper: 'w1', state: 'asked', by: 's1' }]);

  const no = { ...open, members: [asked.members[0]!, member('s2', { accepted: true, promote: false })] };
  expect(told([asked], [no]).map((e) => e.payload)).toEqual([{ whisper: 'w1', state: 'declined', by: 's2' }]);

  const yes = { ...open, async: true };
  expect(told([asked], [yes]).map((e) => e.payload)).toEqual([{ whisper: 'w1', state: 'accepted' }]);
});

test('only whispers still waiting or open are asked after again', () => {
  expect(
    liveWhispers(game([whisper(), { ...open, whisper: 'w2' }, whisper({ whisper: 'w3', state: 'ended' })])),
  ).toEqual(['w1', 'w2']);
});

const post = (body: unknown) => new Request('http://bot/x', { method: 'POST', body: JSON.stringify(body) });
const A = '0b6f2c1e-1111-4222-8333-444455556666';
const B = '0b6f2c1e-1111-4222-8333-444455556667';

test('a whisper names its seats and defaults to an ordinary one', async () => {
  expect(await whisperBody(post({ with: [A] }))).toEqual({ with: [A], async: false, free: false });
  expect(await whisperBody(post({ with: [A, B], async: true }))).toEqual({ with: [A, B], async: true, free: false });
  for (const body of [
    {},
    { with: [] },
    { with: A },
    { with: ['seat 2'] },
    { with: [A, A] },
    { with: [A], free: 'yes' },
  ]) {
    expect(whisperBody(post(body)), JSON.stringify(body)).rejects.toBeInstanceOf(ApiError);
  }
});

test('answers are a plain yes or no; a promotion is asked or answered, never both', async () => {
  expect(await answerBody(post({ accept: false }))).toBe(false);
  expect(answerBody(post({ accept: 'no' }))).rejects.toBeInstanceOf(ApiError);

  expect(await promotionBody(post({ ask: true }))).toEqual({ ask: true });
  expect(await promotionBody(post({ accept: true }))).toEqual({ ask: false, accept: true });
  for (const body of [{}, { ask: false }, { ask: true, accept: true }]) {
    expect(promotionBody(post(body)), JSON.stringify(body)).rejects.toBeInstanceOf(ApiError);
  }
});
