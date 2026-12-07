import { test, expect } from 'bun:test';
import { hydraModes, showFor } from '../../../impl/discord/games/hydra/rules';
import { boothTag, boothThreadName, boothsOf, parseBoothTag } from '../../../impl/discord/games/whispers/rules';
import { seatMembers, seatName, who } from '../../../impl/discord/views/games/seating/render';

test('hidden splits take the masked voice and the den relay with them, whatever is stored', () => {
  for (const hydraVoice of ['separable', 'conjoined'] as const) {
    for (const hydraRelay of ['in-place', 'den'] as const) {
      expect(hydraModes({ hydraVoice, hydraRelay, hydraSplits: 'hidden' })).toEqual({
        voice: 'conjoined',
        relay: 'den',
        splits: 'hidden',
      });
      expect(hydraModes({ hydraVoice, hydraRelay, hydraSplits: 'known' })).toEqual({
        voice: hydraVoice,
        relay: hydraRelay,
        splits: 'known',
      });
    }
  }
});

test('only the town of a game that hides its splits is shown the mask', () => {
  expect(showFor('hidden', false)).toBe('mask');
  expect(showFor('hidden', true)).toBe('names');
  expect(showFor('known', false)).toBe('names');
  expect(showFor('known', true)).toBe('names');
});

const seat = { id: 's', seat: 3, nickname: 'Red' as string | null, traveler: false, state: 'alive' as const };
const hydra = { seat, member: 1n, heads: [{ member: 2n }] };
const name = (member: bigint | null | undefined) => `<@${member}>`;

test('a masked hydra is written by its name and none of its heads is looked up', () => {
  const masked = { ...hydra, masked: true };
  expect(who(masked as never, name)).not.toContain('<@');
  expect(who(masked as never, name)).toContain('Red');
  expect(seatName(masked as never, { '1': 'Ann', '2': 'Bob' })).toBe('Red');
  expect(seatMembers([masked as never])).toEqual([]);

  expect(who(hydra as never, name)).toContain('<@1>');
  expect(who(hydra as never, name)).toContain('<@2>');
  expect(seatMembers([hydra as never])).toEqual([1n, 2n]);
});

test('a masked hydra nobody has named is still not its heads', () => {
  const unnamed = { ...hydra, seat: { ...seat, nickname: null }, masked: true };
  expect(seatName(unnamed as never, { '1': 'Ann', '2': 'Bob' })).toBe('Seat 3');
  expect(who(unnamed as never, name)).not.toContain('<@');
});

test("a booth's tag names the whisper thread it is a side of and the hydra whose side it is", () => {
  const tag = boothTag('thread-1', 'lead-1');
  expect(parseBoothTag(tag)).toEqual({ main: 'thread-1', participant: 'lead-1' });
  expect(parseBoothTag(null)).toBeNull();
  expect(parseBoothTag('a,b')).toBeNull();
  expect(parseBoothTag('a|b|c')).toBeNull();

  const booths = [{ tag }, { tag: boothTag('thread-2', 'lead-1') }, { tag: null }];
  expect(boothsOf(booths, 'thread-1')).toEqual([{ tag }]);
});

test("a booth is named for its hydra first, inside Discord's limit", () => {
  expect(boothThreadName('Red', 'Whisper - Ann, Red')).toBe('Red · Whisper - Ann, Red');
  expect(boothThreadName('Red', 'x'.repeat(200)).length).toBe(100);
});
