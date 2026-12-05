import { test, expect } from 'bun:test';
import { draftOver, moveTo, sameOrder, swap, toBack, toFront } from '../../../impl/discord/views/queue/order';
import { cardChannels, cardsScene } from '../../../impl/discord/views/queue/admin/cards';

const IDS = ['a', 'b', 'c', 'd'];

test('moving takes the place the target holds, in either direction', () => {
  expect(moveTo(IDS, 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
  expect(moveTo(IDS, 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
  expect(moveTo(IDS, 'a', 'd')).toEqual(['b', 'c', 'd', 'a']);
});

test('a move onto itself or naming something absent changes nothing', () => {
  expect(moveTo(IDS, 'a', 'a')).toEqual(IDS);
  expect(moveTo(IDS, 'x', 'a')).toEqual(IDS);
  expect(moveTo(IDS, 'a', 'x')).toEqual(IDS);
});

test('swapping trades two places and leaves the rest', () => {
  expect(swap(IDS, 'a', 'd')).toEqual(['d', 'b', 'c', 'a']);
  expect(swap(IDS, 'a', 'x')).toEqual(IDS);
});

test('either end', () => {
  expect(toFront(IDS, 'c')).toEqual(['c', 'a', 'b', 'd']);
  expect(toBack(IDS, 'b')).toEqual(['a', 'c', 'd', 'b']);
  expect(toFront(IDS, 'x')).toEqual(IDS);
});

test('nothing here mutates the order it was given', () => {
  const before = [...IDS];
  moveTo(IDS, 'a', 'c');
  swap(IDS, 'a', 'b');
  toFront(IDS, 'd');
  toBack(IDS, 'a');
  expect(IDS).toEqual(before);
});

test('a draft stands only while it arranges exactly what is there', () => {
  expect(draftOver(IDS, ['d', 'c', 'b', 'a'])).toEqual(['d', 'c', 'b', 'a']);
  expect(draftOver(IDS, null)).toEqual(IDS);
  // A queue made or deleted since, and a draft that names one twice.
  expect(draftOver(IDS, ['a', 'b', 'c'])).toEqual(IDS);
  expect(draftOver(IDS, ['a', 'b', 'c', 'x'])).toEqual(IDS);
  expect(draftOver(IDS, ['a', 'a', 'b', 'c'])).toEqual(IDS);
  expect(sameOrder(IDS, [...IDS])).toBe(true);
  expect(sameOrder(IDS, ['b', 'a', 'c', 'd'])).toBe(false);
});

const card = (id: string, channel: bigint | null, message: bigint | null) => ({ id, name: id, channel, message });

const CARDS = [
  card('late', 1n, 30n),
  card('early', 1n, 10n),
  card('middle', 1n, 20n),
  card('alone', 2n, 5n),
  card('x', 3n, 2n),
  card('y', 3n, 1n),
  card('cardless', null, null),
];

test('only channels with two cards can be put in order, each read from the top', () => {
  const channels = cardChannels(CARDS);
  expect([...channels.keys()].sort()).toEqual(['1', '3']);
  expect(channels.get('1')!.map((c) => c.id)).toEqual(['early', 'middle', 'late']);
});

test("the scene prefers the channel in state, then the pane's own, then the fullest", () => {
  const blank = { channel: null, order: null, card: null, mode: null };
  expect(cardsScene(CARDS, { ...blank, channel: '3' }, 1n).channel).toBe('3');
  expect(cardsScene(CARDS, blank, 3n).channel).toBe('3');
  expect(cardsScene(CARDS, blank, 2n).channel).toBe('1');
  expect(cardsScene(CARDS, { ...blank, channel: '2' }, 9n).channel).toBe('1');
  expect(cardsScene([card('alone', 2n, 5n)], blank, 2n).channel).toBeNull();
});

test('a draft for another channel does not carry over', () => {
  const scene = cardsScene(CARDS, { channel: '3', order: ['late', 'middle', 'early'], card: null, mode: null }, 1n);
  expect(scene.draft).toEqual(['y', 'x']);
  expect(scene.changed).toBe(false);
});
