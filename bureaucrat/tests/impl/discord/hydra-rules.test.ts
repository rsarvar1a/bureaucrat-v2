import { test, expect } from 'bun:test';
import {
  barredFromActing,
  hydraAvatar,
  hydraModes,
  mutedInTown,
  seatPersona,
  speaksAsSeat,
  townThreads,
  MAX_HEADS,
  headRefusal,
  seatCalled,
  seatCalledPlain,
  type HeadCandidate,
} from '../../../impl/discord/games/hydra/rules';

const free: HeadCandidate = {
  seat: { led: true, heads: 0 },
  role: 'Player',
  isHead: false,
  seated: false,
  leads: false,
  running: false,
};

test('an unseated Player may join a seat somebody holds', () => {
  expect(headRefusal(free)).toBeNull();
  expect(headRefusal({ ...free, running: true })).toBeNull();
});

test('the seat must exist and be held', () => {
  expect(headRefusal({ ...free, seat: null })).toBe('no-seat');
  expect(headRefusal({ ...free, seat: { led: false, heads: 0 } })).toBe('empty-seat');
});

test('only a Player who is in no hydra yet may join', () => {
  for (const role of ['Storyteller', 'Kibitzer', 'Backpacker', null, undefined]) {
    expect(headRefusal({ ...free, role }), String(role)).toBe('not-player');
  }
  expect(headRefusal({ ...free, isHead: true })).toBe('already-head');
  expect(headRefusal({ ...free, seated: true, leads: true })).toBe('leads-hydra');
});

test('a Player seated alone may fold their seat in only before the game starts', () => {
  expect(headRefusal({ ...free, seated: true })).toBeNull();
  expect(headRefusal({ ...free, seated: true, running: true })).toBe('seated-midgame');
});

test('a seat holds its lead and four more', () => {
  expect(headRefusal({ ...free, seat: { led: true, heads: MAX_HEADS - 2 } })).toBeNull();
  expect(headRefusal({ ...free, seat: { led: true, heads: MAX_HEADS - 1 } })).toBe('full');
});

const name = (member: bigint) => `<${member}>`;

test('a seat one member holds is called as it always was', () => {
  expect(seatCalled({ nickname: null, lead: 1n, heads: [] }, name)).toBe('<1>');
  expect(seatCalled({ nickname: 'Red', lead: 1n, heads: [] }, name)).toBe('<1> (Red)');
  expect(seatCalled({ nickname: null, lead: null, heads: [] }, name)).toBe('**Empty seat**');
  expect(seatCalled({ nickname: 'Fabled', lead: null, heads: [] }, name)).toBe('**Fabled**');
});

test('a hydra goes by its name, with its heads after it unless masked', () => {
  const red = { nickname: 'Red', lead: 1n, heads: [2n, 3n] };
  expect(seatCalled(red, name)).toBe('**Red** (<1>, <2>, <3>)');
  expect(seatCalled(red, name, 'mask')).toBe('**Red**');
  expect(seatCalled({ ...red, nickname: null }, name, 'mask')).toBe('**Hydra**');
});

test('plain names fit a label: the nickname, else the heads joined', () => {
  expect(seatCalledPlain({ nickname: 'Red', lead: 1n, heads: [2n] }, name)).toBe('Red');
  expect(seatCalledPlain({ nickname: null, lead: 1n, heads: [2n] }, name)).toBe('<1> + <2>');
  expect(seatCalledPlain({ nickname: null, lead: 1n, heads: [] }, name)).toBe('<1>');
  expect(seatCalledPlain({ nickname: null, lead: null, heads: [] }, name)).toBe('Empty seat');
});

test('a hydra with no picture of its own gets an identicon that is its alone and always the same', () => {
  const red = hydraAvatar({ id: 'seat-red', avatar: null });
  expect(red).toMatch(/^https:\/\/gravatar\.com\/avatar\/[0-9a-f]{64}\.png\?d=identicon&f=y&s=256$/);
  expect(hydraAvatar({ id: 'seat-red', avatar: null })).toBe(red);
  expect(hydraAvatar({ id: 'seat-blue', avatar: null })).not.toBe(red);
  expect(hydraAvatar({ id: 'seat-red', avatar: 'https://x/y.png' })).toBe('https://x/y.png');
});

test("only a hydra's other heads are kept from acting, and only where its lead alone acts for it", () => {
  expect(barredFromActing('lead', true)).toBe(true);
  expect(barredFromActing('lead', false)).toBe(false);
  expect(barredFromActing('any', true)).toBe(false);
  expect(barredFromActing('any', false)).toBe(false);
});

test('a head is read-only in town only while a running game speaks from the den', () => {
  const den = { voice: 'conjoined', relay: 'den' } as const;
  expect(mutedInTown(den, true, true)).toBe(true);
  expect(mutedInTown(den, false, true)).toBe(false);
  expect(mutedInTown(den, true, false)).toBe(false);
  expect(mutedInTown({ voice: 'conjoined', relay: 'in-place' }, true, true)).toBe(false);
  expect(mutedInTown({ voice: 'separable', relay: 'den' }, true, true)).toBe(false);
  expect(
    mutedInTown(hydraModes({ hydraVoice: 'separable', hydraRelay: 'in-place', hydraSplits: 'hidden' }), true, true),
  ).toBe(true);
});

test('the town talks in threads only where splits are hidden', () => {
  expect(townThreads({ hydraSplits: 'hidden', hydraTown: true })).toBe(true);
  expect(townThreads({ hydraSplits: 'known', hydraTown: true })).toBe(false);
  expect(townThreads({ hydraSplits: 'hidden', hydraTown: false })).toBe(false);
});

test('where splits are hidden every held seat is a hydra, if only of one', () => {
  expect(speaksAsSeat(true, 'known')).toBe(true);
  expect(speaksAsSeat(false, 'known')).toBe(false);
  expect(speaksAsSeat(false, 'hidden')).toBe(true);

  const name = (member: bigint) => `<${member}>`;
  expect(seatCalled({ nickname: 'Red', lead: 1n, heads: [] }, name, 'mask')).toBe('**Red**');
  expect(seatCalled({ nickname: 'Red', lead: 1n, heads: [] }, name, 'names')).toBe('<1> (Red)');
  expect(seatPersona(4)).toBe('Seat 4');
});
