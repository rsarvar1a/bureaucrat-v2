import { test, expect } from 'bun:test';
import { isRead, readStep, writeStep, type ExportLike } from '../../../impl/discord/games/offsite/steps';

const exp = (state: ExportLike['state'], destination: string | null = null): ExportLike => ({
  id: `${state}:${destination}`,
  destination,
  state,
});

test('an export counts as read once its reading is behind it', () => {
  expect((['reading', 'read', 'copying', 'copied', 'failed'] as const).filter((s) => isRead(exp(s)))).toEqual([
    'read',
    'copying',
    'copied',
  ]);
});

test('a game is read once, whichever export read it', () => {
  expect(readStep([])).toBe('start');
  expect(readStep([exp('failed')])).toBe('start');
  expect(readStep([exp('failed', 'a')])).toBe('start');
  expect(readStep([exp('reading', 'a')])).toBe('running');
  expect(readStep([exp('read')])).toBe('read');
  expect(readStep([exp('copied', 'a')])).toBe('read');
  expect(readStep([exp('failed'), exp('copying', 'a')])).toBe('read');
});

test('a sync never queues a game nothing has read', () => {
  expect(writeStep([], 'a', false, null)).toBe('unread');
  expect(writeStep([exp('failed')], 'a', false, null)).toBe('unread');
  expect(writeStep([exp('reading')], 'a', false, null)).toBe('unread');
  expect(writeStep([exp('failed', 'a')], 'a', false, 'reading')).toBe('unread');
});

test('a sync copies what has been read', () => {
  expect(writeStep([exp('read')], 'a', false, null)).toBe('start');
  expect(writeStep([exp('copied', 'b')], 'a', false, null)).toBe('start');
  expect(writeStep([exp('read', 'a')], 'a', false, null)).toBe('start');
});

test('a sync leaves alone what is there or under way', () => {
  expect(writeStep([exp('copied', 'a')], 'a', false, null)).toBe('copied');
  expect(writeStep([exp('copied', 'a')], 'a', true, null)).toBe('private');
  expect(writeStep([exp('reading', 'a')], 'a', false, null)).toBe('running');
  expect(writeStep([exp('copying', 'a'), exp('read')], 'a', false, null)).toBe('running');
});

test('a copy that stopped carries on, from another read if its own never finished', () => {
  expect(writeStep([exp('failed', 'a')], 'a', false, 'copying')).toBe('start');
  expect(writeStep([exp('failed', 'a')], 'a', false, 'read')).toBe('start');
  expect(writeStep([exp('failed', 'a'), exp('read')], 'a', false, 'reading')).toBe('restart');
});
