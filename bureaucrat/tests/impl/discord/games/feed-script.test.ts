import { test, expect } from 'bun:test';
import { charactersIn, scriptShown } from '../../../../impl/discord/games/feed/script';

test('a script lists its characters, with an ability only where the JSON states one', () => {
  const json = [
    { id: '_meta', name: 'Mixed Bag', author: 'someone' },
    'washerwoman',
    { id: 'fortune_teller' },
    {
      id: 'brewmaster',
      name: 'Brewmaster',
      team: 'townsfolk',
      ability: ' Each night, choose a player: they are drunk. ',
    },
    'imp',
  ];

  expect(charactersIn(json)).toEqual([
    { id: 'washerwoman', name: 'Washerwoman', team: 'townsfolk' },
    { id: 'fortuneteller', name: 'Fortune Teller', team: 'townsfolk' },
    {
      id: 'brewmaster',
      name: 'Brewmaster',
      team: 'townsfolk',
      ability: 'Each night, choose a player: they are drunk.',
    },
    { id: 'imp', name: 'Imp', team: 'demon' },
  ]);
});

test('a script with no JSON, or one that does not parse, lists none', () => {
  expect(charactersIn(null)).toEqual([]);
  expect(charactersIn({ not: 'an array' })).toEqual([]);
  expect(charactersIn([{ name: 'no id' }])).toEqual([]);
});

test('the snapshot carries the characters beside the name', () => {
  expect(scriptShown(undefined)).toBeNull();
  expect(scriptShown({ name: 'Trouble Brewing', author: null, link: null, json: ['imp'] })).toEqual({
    name: 'Trouble Brewing',
    author: null,
    link: null,
    characters: [{ id: 'imp', name: 'Imp', team: 'demon' }],
  });
});
