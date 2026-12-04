import { test, expect } from 'bun:test';
import {
  entryModeFrom,
  modesFor,
  modesFromEntry,
  nextSignupMode,
  signupModeOf,
  signupModePatch,
  type SignupModeColumns,
} from '../../../impl/discord/games/signup-modes';

const settings = (over: Partial<SignupModeColumns> = {}): SignupModeColumns => ({
  playerSignups: 'applications',
  kibitzerSignups: 'applications',
  storytellerSignups: 'applications',
  backpackerSignups: 'closed',
  ...over,
});

test('a Storyteller is never open: by applications or closed', () => {
  expect(modesFor('Storyteller')).toEqual(['applications', 'closed']);
  expect(signupModeOf(settings({ storytellerSignups: 'open' }), 'Storyteller')).toBe('applications');
  expect(signupModePatch('Storyteller', 'open')).toEqual({ storytellerSignups: 'applications' });
});

test('each role reads and writes its own column', () => {
  const s = settings({ playerSignups: 'open', kibitzerSignups: 'closed' });
  expect(signupModeOf(s, 'Player')).toBe('open');
  expect(signupModeOf(s, 'Kibitzer')).toBe('closed');
  expect(signupModeOf(s, 'Storyteller')).toBe('applications');
  expect(signupModePatch('Kibitzer', 'open')).toEqual({ kibitzerSignups: 'open' });
});

test('a press walks every mode on offer and comes back round', () => {
  for (const role of ['Player', 'Kibitzer', 'Storyteller'] as const) {
    const modes = modesFor(role);
    let mode = modes[0]!;
    const seen = [mode];
    for (let i = 1; i < modes.length; i += 1) seen.push((mode = nextSignupMode(role, mode)));
    expect(seen).toEqual(modes);
    expect(nextSignupMode(role, mode)).toBe(modes[0]!);
  }
});

test("a claimed entry's mode carries to every role, short of opening the Storytellers", () => {
  expect(modesFromEntry('open')).toEqual({
    playerSignups: 'open',
    kibitzerSignups: 'open',
    storytellerSignups: 'applications',
  });
  expect(modesFromEntry('closed')).toEqual({
    playerSignups: 'closed',
    kibitzerSignups: 'closed',
    storytellerSignups: 'closed',
  });
});

test('a withdrawn game goes back as an entry taking signups the way its Players did', () => {
  expect(entryModeFrom(settings({ playerSignups: 'open', kibitzerSignups: 'closed' }))).toBe('open');
});

test('a Backpacker is never open, and an entry leaves backpacking as the game has it', () => {
  expect(modesFor('Backpacker')).toEqual(['applications', 'closed']);
  expect(signupModeOf(settings({ backpackerSignups: 'open' }), 'Backpacker')).toBe('applications');
  expect(signupModePatch('Backpacker', 'applications')).toEqual({ backpackerSignups: 'applications' });
  expect(modesFromEntry('open')).not.toHaveProperty('backpackerSignups');
});
