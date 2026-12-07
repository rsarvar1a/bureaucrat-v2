import { test, expect } from 'bun:test';
import { threadKindsForRole } from '../../../impl/discord/games/membership';

test('a Storyteller is in everything, a Kibitzer in kibitz and the ST threads, a Player in nothing by role', () => {
  expect(threadKindsForRole('Storyteller')).toEqual([
    'storyteller',
    'config',
    'kibitz',
    'ST thread',
    'whisper',
    'reveal',
    'reactions',
    'town',
  ]);
  expect(threadKindsForRole('Kibitzer')).toEqual(['kibitz', 'ST thread', 'town']);
  expect(threadKindsForRole('Kibitzer', true)).toEqual(['kibitz', 'town']);
  expect(threadKindsForRole('Storyteller', true)).toContain('ST thread');
  expect(threadKindsForRole('Player')).toEqual([]);
  expect(threadKindsForRole('Backpacker')).toEqual([]);
});
