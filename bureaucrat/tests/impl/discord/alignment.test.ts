import { test, expect } from 'bun:test';
import {
  defaultAlignment,
  nextAlignment,
  roleEmoteNames,
  teamLookup,
} from '../../../../frontend/shared/clocktower/alignment';
import { roleEmote, roleLook } from '../../../impl/discord/views/games/seating/render';

test('townsfolk and outsiders default good, minions and demons evil, the rest unaligned', () => {
  expect(defaultAlignment('townsfolk')).toBe('good');
  expect(defaultAlignment('outsider')).toBe('good');
  expect(defaultAlignment('minion')).toBe('evil');
  expect(defaultAlignment('demon')).toBe('evil');
  for (const team of ['traveler', 'fabled', 'loric', 'unknown', null] as const)
    expect(defaultAlignment(team)).toBeNull();
});

test('the override cycles default, good, evil', () => {
  expect(nextAlignment(null)).toBe('good');
  expect(nextAlignment('good')).toBe('evil');
  expect(nextAlignment('evil')).toBeNull();
});

test('an aligned role tries its variant icon before the plain name', () => {
  expect(roleEmoteNames('Barista', 'evil')).toEqual(['barista_e', 'barista']);
  expect(roleEmoteNames('Snake Charmer', 'good')).toEqual(['snakecharmer_g', 'snakecharmer']);
  expect(roleEmoteNames('Beggar', null)).toEqual(['beggar']);
});

test('the team of a role comes from the script, then the official list', () => {
  const teamOf = teamLookup([{ id: 'homebrew', name: 'Home Brew', team: 'minion' }]);
  expect(teamOf('Home Brew')).toBe('minion');
  expect(teamOf('homebrew')).toBe('minion');
  expect(teamOf('Imp')).toBe('demon');
  expect(teamOf('Nobody')).toBeNull();
  expect(teamOf(null)).toBeNull();
  expect(teamLookup(null)('Librarian')).toBe('townsfolk');
});

test("a role turned against its team shows the aligned icon over a server's plain one", () => {
  const emoji = (name: string) => [name, { id: name, name, animated: false }] as const;
  const client = {
    guilds: { cache: new Map([['1', { id: '1', emojis: { cache: new Map([emoji('puzzlemaster'), emoji('imp')]) } }]]) },
    application: {
      emojis: { cache: new Map(['puzzlemaster_g', 'puzzlemaster_e', 'imp_e', 'saint_g'].map(emoji)) },
    },
  };
  const look = roleLook(client, '1', null);

  // Left to its team, the server's own art still wins.
  expect(roleEmote('Puzzlemaster', look)?.name).toBe('puzzlemaster');
  expect(roleEmote('Puzzlemaster', look, 'good')?.name).toBe('puzzlemaster');
  expect(roleEmote('Puzzlemaster', look, 'evil')?.name).toBe('puzzlemaster_e');
  // With no aligned icon anywhere, the plain one is still better than nothing.
  expect(roleEmote('Imp', look, 'good')?.name).toBe('imp');
  expect(roleEmote('Saint', look, 'evil')).toBeNull();
});
