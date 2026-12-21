import { test, expect } from 'bun:test';
import { buildCustomId } from '../../../../engine/discord/views/custom-id';
import {
  CAP_MODES,
  capFrom,
  capOf,
  countedPlace,
  counting,
  limitOf,
  nextCapMode,
  overBy,
  snoozeOf,
  tellingOf,
  warns,
  type CapSettings,
  type Claim,
} from '../../../../impl/discord/games/caps/rules';

const settings = (postCapMode: CapSettings['postCapMode']): CapSettings => ({ postCapMode, postCap: 30 });

test('the mode cycle visits every mode and comes back', () => {
  let mode = CAP_MODES[0]!;
  const seen = new Set<string>();
  for (let i = 0; i < CAP_MODES.length; i++) {
    seen.add(mode);
    mode = nextCapMode(mode);
  }
  expect(seen.size).toBe(CAP_MODES.length);
  expect(mode).toBe(CAP_MODES[0]!);
});

test('one cap holds every phase, and none while caps are off or no number is set', () => {
  expect(capOf(settings('soft'))).toBe(30);
  expect(capOf(settings('hard'))).toBe(30);
  expect(capOf(settings('off'))).toBeNull();
  expect(capOf({ postCapMode: 'hard', postCap: null })).toBeNull();
  expect(counting(settings('off'))).toBe(false);
  // With no number, messages are still counted while caps are on.
  expect(counting({ postCapMode: 'soft' })).toBe(true);
});

test('only a hard cap stops the count', () => {
  expect(limitOf(settings('hard'))).toBe(30);
  expect(limitOf(settings('soft'))).toBeNull();
  expect(limitOf(settings('off'))).toBeNull();
  expect(limitOf({ postCapMode: 'hard', postCap: null })).toBeNull();
});

test('a typed cap is a whole number of messages, or blank for none', () => {
  expect(capFrom(' 30 ')).toEqual({ ok: true, cap: 30 });
  expect(capFrom('')).toEqual({ ok: true, cap: null });
  // Anything the column holds is taken, however silly.
  expect(capFrom('0')).toEqual({ ok: true, cap: 0 });
  expect(capFrom('2147483647')).toEqual({ ok: true, cap: 2147483647 });
  for (const bad of ['-3', '2.5', 'thirty', '2147483648', '9'.repeat(20)]) expect(capFrom(bad)).toEqual({ ok: false });
});

test('the town square and public threads count; private ones never do', () => {
  expect(countedPlace({ kind: null, type: 'channel' })).toBe(true);
  expect(countedPlace({ kind: 'public', type: 'public-thread' })).toBe(true);
  expect(countedPlace({ kind: 'town', type: 'private-thread' })).toBe(true);
  expect(countedPlace({ kind: null, type: 'public-thread' })).toBe(true);
  expect(countedPlace({ kind: null, type: 'private-thread' })).toBe(false);
  for (const kind of [
    'storyteller',
    'kibitz',
    'ST thread',
    'whisper',
    'config',
    'reveal',
    'reactions',
    'booth',
    'den',
  ]) {
    expect(countedPlace({ kind, type: 'public-thread' })).toBe(false);
  }
});

test('a soft cap warns past the cap, and not while snoozed', () => {
  expect(warns({ count: 30, cap: 30, quietUntil: 0 })).toBe(false);
  expect(warns({ count: 31, cap: 30, quietUntil: 0 })).toBe(true);
  expect(warns({ count: 31, cap: null, quietUntil: 0 })).toBe(false);
  // Snoozed at 31 for five more: quiet through 35, back on the fifth.
  expect(warns({ count: 35, cap: 30, quietUntil: 36 })).toBe(false);
  expect(warns({ count: 36, cap: 30, quietUntil: 36 })).toBe(true);
  expect(overBy({ count: 36, cap: 30 })).toBe(6);
  expect(overBy({ count: 3, cap: 30 })).toBe(0);
});

test('a snooze is any whole number of messages the column holds', () => {
  expect(snoozeOf(' 5 ')).toBe(5);
  expect(snoozeOf('2147483647')).toBe(2147483647);
  for (const bad of ['', '-3', '2.5', 'ten', '2147483648']) expect(snoozeOf(bad)).toBeNull();
});

test('what a seat is told follows the claim', () => {
  const allowed = (mode: 'soft' | 'hard', count: number, cap: number | null, quietUntil = 0): Claim => ({
    counted: true,
    allowed: true,
    seat: 's',
    phase: 'p',
    mode,
    cap,
    count,
    quietUntil,
  });
  expect(tellingOf({ counted: false })).toBeNull();
  expect(tellingOf(allowed('soft', 30, 30))).toBeNull();
  expect(tellingOf(allowed('soft', 32, 30))).toEqual({ kind: 'over', count: 32, cap: 30 });
  expect(tellingOf(allowed('soft', 32, 30, 40))).toBeNull();
  expect(tellingOf(allowed('soft', 32, null))).toBeNull();
  expect(tellingOf(allowed('hard', 29, 30))).toBeNull();
  expect(tellingOf(allowed('hard', 30, 30))).toEqual({ kind: 'reached', cap: 30 });
  expect(tellingOf({ counted: true, allowed: false, seat: 's', phase: 'p', cap: 30 })).toEqual({
    kind: 'removed',
    cap: 30,
  });
});

test("the Caps window's custom ids stay under the cap", () => {
  const viewId = '0'.repeat(36);
  for (const action of ['mode', 'cap', 'cap-submit']) {
    expect(() => buildCustomId('view::gcaps', action, viewId)).not.toThrow();
  }
});
