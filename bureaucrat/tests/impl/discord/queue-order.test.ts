import { test, expect } from 'bun:test';
import { moveTo, nudge, toBack, toFront } from '../../../impl/discord/views/queue/order';

const IDS = ['a', 'b', 'c', 'd'];

test('moving takes the slot the target holds, in either direction', () => {
  expect(moveTo(IDS, 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
  expect(moveTo(IDS, 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
  expect(moveTo(IDS, 'a', 'd')).toEqual(['b', 'c', 'd', 'a']);
});

test('a move onto itself or naming something absent changes nothing', () => {
  expect(moveTo(IDS, 'a', 'a')).toEqual(IDS);
  expect(moveTo(IDS, 'x', 'a')).toEqual(IDS);
  expect(moveTo(IDS, 'a', 'x')).toEqual(IDS);
});

test('a nudge trades places with the neighbour and stops at the ends', () => {
  expect(nudge(IDS, 'c', -1)).toEqual(['a', 'c', 'b', 'd']);
  expect(nudge(IDS, 'c', 1)).toEqual(['a', 'b', 'd', 'c']);
  expect(nudge(IDS, 'a', -1)).toEqual(IDS);
  expect(nudge(IDS, 'd', 1)).toEqual(IDS);
  expect(nudge(IDS, 'x', 1)).toEqual(IDS);
});

test('either end', () => {
  expect(toFront(IDS, 'c')).toEqual(['c', 'a', 'b', 'd']);
  expect(toBack(IDS, 'b')).toEqual(['a', 'c', 'd', 'b']);
  expect(toFront(IDS, 'x')).toEqual(IDS);
});

test('nothing here mutates the order it was given', () => {
  const before = [...IDS];
  moveTo(IDS, 'a', 'c');
  nudge(IDS, 'a', 1);
  toFront(IDS, 'd');
  toBack(IDS, 'a');
  expect(IDS).toEqual(before);
});
