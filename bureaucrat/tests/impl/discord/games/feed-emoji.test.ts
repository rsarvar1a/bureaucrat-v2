import { test, expect } from 'bun:test';
import {
  customEmojiIn,
  emojiFinder,
  expandEmoji,
  namedEmojiIn,
  type Emoji,
} from '../../../../impl/discord/games/feed/emoji-rules';
import { tidy } from '../../../../impl/discord/games/feed/tidy';

const emoji = (name: string, from: Emoji['from'], id = '1'): Emoji => ({
  name,
  animated: false,
  mention: `<:${name}:${id}>`,
  url: '',
  from,
});

test('a name is written out where it is known and left alone where it is not', () => {
  const find = (name: string) => (name === 'imp' ? '<:imp:42>' : null);
  expect(expandEmoji('the :imp: did it :shrug:', find)).toBe('the <:imp:42> did it :shrug:');
});

test('what Discord already wrote out, and a time of day, are not names', () => {
  const find = () => '<:x:1>';
  expect(expandEmoji('<:imp:42> <a:spin:43> at 10:30:45', find)).toBe('<:imp:42> <a:spin:43> at 10:30:45');
  expect(namedEmojiIn('<:imp:42> :imp: :imp: :a:')).toEqual(['imp']);
});

test('the earlier source wins a name, and the spelling as written wins over another case', () => {
  const find = emojiFinder([emoji('Imp', 'server', '1'), emoji('imp', 'app', '2'), emoji('pog', 'seen', '3')]);
  expect(find('Imp')?.from).toBe('server');
  expect(find('imp')?.from).toBe('app');
  expect(find('IMP')?.from).toBe('server');
  expect(find('POG')?.from).toBe('seen');
  expect(find('nope')).toBeNull();
});

test('custom emoji in text are found once each', () => {
  expect(customEmojiIn('<:imp:42> <a:spin:43> <:imp:42>')).toEqual([
    { token: '<:imp:42>', name: 'imp', id: '42', animated: false },
    { token: '<a:spin:43>', name: 'spin', id: '43', animated: true },
  ]);
});

test('a reader is given emoji by name with a picture, a copy under the name of what it copies', () => {
  const names = { members: new Map(), roles: new Map(), emoji: new Map([['900', 'pog']]) };
  const read = tidy(names, 'nice <:rx_900:901> <a:spin:43> <:rx_555:556>');
  expect(read.content).toBe('nice :pog: :spin: :rx_555:');
  expect(read.emoji).toEqual([
    { name: 'pog', animated: false, url: 'https://cdn.discordapp.com/emojis/901.png' },
    { name: 'spin', animated: true, url: 'https://cdn.discordapp.com/emojis/43.gif' },
    { name: 'rx_555', animated: false, url: 'https://cdn.discordapp.com/emojis/556.png' },
  ]);
});
