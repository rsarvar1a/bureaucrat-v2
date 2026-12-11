import { test, expect } from 'bun:test';
import { ApiError } from '../../../../engine/api/http';
import { nominationBody, textBody, voteBody } from '../../../../impl/api/params';
import {
  changes,
  marksOf,
  type HandMark,
  type NominationMark,
  type Watched,
} from '../../../../impl/discord/games/feed/marks';

const hand = (seat: string, patch: Partial<HandMark> = {}): HandMark => ({
  seat,
  public: null,
  locked: false,
  yes: null,
  weight: null,
  ...patch,
});

const nomination = (patch: Partial<NominationMark> = {}): NominationMark => ({
  nomination: 'n1',
  kind: 'execution',
  plaintiff: 's1',
  defendant: 's2',
  accusation: null,
  defense: null,
  required: 2,
  status: 'open',
  tally: 0,
  block: false,
  votes: [hand('s1'), hand('s2')],
  ...patch,
});

const day = (ballots: NominationMark[], patch: Partial<Watched> = {}) =>
  marksOf({
    state: 'running',
    phase: { kind: 'day', on: 2 },
    nominations: { on: 2, status: 'open' },
    published: null,
    ballots,
    whispers: [],
    bots: { p1: { participant: 'p1', seat: 's1', number: 1, lead: true, heads: [] } },
    ...patch,
  });

const kinds = (before: NominationMark[], after: NominationMark[]) =>
  changes(day(before), day(after)).events.map((event) => [event.kind, event.payload]);

test('a nomination made in a watched game is told to everyone, without its hands', () => {
  const { events } = changes(day([]), day([nomination({ accusation: 'lied' })]));
  expect(events).toEqual([
    {
      kind: 'nomination.made',
      payload: {
        nomination: 'n1',
        kind: 'execution',
        plaintiff: 's1',
        defendant: 's2',
        accusation: 'lied',
        required: 2,
      },
    },
  ]);
});

test('nominations already there when a game is first watched are the snapshot’s to tell', () => {
  const { events } = changes({}, day([nomination()]));
  expect(events.map((event) => event.kind)).toEqual(['game.joined', 'seat.assigned']);
});

test('an argument written is told with only what changed', () => {
  expect(kinds([nomination()], [nomination({ defense: 'no' })])).toEqual([
    ['nomination.updated', { nomination: 'n1', defense: 'no' }],
  ]);
});

test('a stated vote, a lock, a relock and an unlock are each told', () => {
  const said = nomination({ votes: [hand('s1', { public: 'yes' }), hand('s2')] });
  expect(kinds([nomination()], [said])).toEqual([['vote.changed', { nomination: 'n1', seat: 's1', public: 'yes' }]]);

  const locked = nomination({
    tally: 1,
    votes: [hand('s1', { public: 'yes', locked: true, yes: true, weight: 1 }), hand('s2')],
  });
  expect(kinds([said], [locked])).toEqual([['vote.locked', { nomination: 'n1', seat: 's1', yes: true, weight: 1 }]]);
  expect(kinds([locked], [locked])).toEqual([]);

  const relocked = nomination({
    votes: [hand('s1', { public: 'yes', locked: true, yes: false, weight: 1 }), hand('s2')],
  });
  expect(kinds([locked], [relocked])).toEqual([
    ['vote.locked', { nomination: 'n1', seat: 's1', yes: false, weight: 1 }],
  ]);
  expect(kinds([locked], [said])).toEqual([['vote.unlocked', { nomination: 'n1', seat: 's1' }]]);
});

test('finalizing says the result and the block once; a reset reopens it', () => {
  const open = nomination({ tally: 2 });
  const passed = nomination({ tally: 2, status: 'passed', block: true });
  expect(kinds([open], [passed])).toEqual([
    ['nomination.finalized', { nomination: 'n1', tally: 2, passed: true, block: true }],
  ]);
  expect(kinds([passed], [open])).toEqual([
    ['nomination.updated', { nomination: 'n1', block: false }],
    ['nomination.reopened', { nomination: 'n1' }],
  ]);
});

test('a block that moves to another nomination is told on the one that lost it', () => {
  const first = nomination({ status: 'passed', block: true });
  expect(kinds([first], [{ ...first, block: false }])).toEqual([
    ['nomination.updated', { nomination: 'n1', block: false }],
  ]);
});

test('a nomination taken back during its day is told; one left behind by the day is not', () => {
  expect(kinds([nomination()], [])).toEqual([['nomination.removed', { nomination: 'n1' }]]);

  const night = day([], { phase: { kind: 'night', on: 3 }, nominations: null });
  expect(changes(day([nomination()]), night).events.map((event) => event.kind)).toEqual(['phase.moved']);
});

test('a game whose bots have all gone forgets its nominations in silence', () => {
  const gone = changes(day([nomination()]), {});
  expect(gone.events).toEqual([]);
  expect(gone.unset).toContain('nom:n1');
});

const put = (body: unknown) =>
  new Request('http://bot/x', { method: 'PUT', body: typeof body === 'string' ? body : JSON.stringify(body) });
const SEAT = '0b6f2c1e-1111-4222-8333-444455556666';

test('a nomination names a seat or the Storyteller', async () => {
  expect(await nominationBody(put({ target: SEAT, accusation: 'lied' }))).toEqual({ target: SEAT, accusation: 'lied' });
  expect(await nominationBody(put({ target: 'storyteller' }))).toEqual({ target: null, accusation: '' });
  for (const body of [{}, { target: 'seat 4' }, { target: 4 }, { target: SEAT, accusation: 'x'.repeat(401) }]) {
    expect(nominationBody(put(body)), JSON.stringify(body)).rejects.toBeInstanceOf(ApiError);
  }
});

test('a vote leaves out what it does not change and clears with null', async () => {
  expect(await voteBody(put({ public: 'yes' }))).toEqual({ public: 'yes' });
  expect(await voteBody(put({ public: null, private: 'no really' }))).toEqual({ public: null, private: 'no really' });
  for (const body of [{}, { public: 1 }, { private: 'x'.repeat(151) }, 'nope']) {
    expect(voteBody(put(body)), JSON.stringify(body)).rejects.toBeInstanceOf(ApiError);
  }
});

test('an argument is a text of up to 400 characters', async () => {
  expect(await textBody(put({ text: '' }))).toBe('');
  expect(textBody(put({ text: 'x'.repeat(401) }))).rejects.toBeInstanceOf(ApiError);
  expect(textBody(put({}))).rejects.toBeInstanceOf(ApiError);
});
