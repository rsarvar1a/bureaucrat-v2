import { test, expect } from 'bun:test';
import {
  customEmojiIn,
  emojiFinder,
  expandCalledEmoji,
  expandEmoji,
  hasCalledEmoji,
  heldEmoji,
  namedEmojiIn,
  swapEmoji,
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

test('an emoji with a stand-in is written as it, every time it appears, and the rest stay as typed', () => {
  const swaps = new Map([['<:imp:42>', '<:rx_42:900>']]);
  expect(swapEmoji('<:imp:42> and <a:spin:7> and <:imp:42>', swaps)).toBe(
    '<:rx_42:900> and <a:spin:7> and <:rx_42:900>',
  );
  expect(swapEmoji('<:rx_42:900>', swaps)).toBe('<:rx_42:900>');
  expect(swapEmoji('no emoji :imp: here', new Map())).toBe('no emoji :imp: here');
});

test('an emoji called for by name is written out, and the mark goes with it', () => {
  const find = (name: string) => (name === 'pog' ? '<:rx_900:901>' : null);
  expect(expandCalledEmoji('!:pog: nice (!:pog:)', find)).toBe('<:rx_900:901> nice (<:rx_900:901>)');
  expect(expandCalledEmoji('well !:nope: then', find)).toBe('well !:nope: then');
  expect(hasCalledEmoji('so !:pog:')).toBe(true);
});

test('a name without the mark, or a mark inside a word, calls for nothing', () => {
  const find = () => '<:x:1>';
  expect(expandCalledEmoji(':pog: wow!:pog: at 10:30:45', find)).toBe(':pog: wow!:pog: at 10:30:45');
  expect(hasCalledEmoji(':pog: wow!:pog:')).toBe(false);
});

test("a call Discord's client already wrote out only loses its mark", () => {
  expect(expandCalledEmoji('!<:imp:42> and !<a:spin:43>', () => null)).toBe('<:imp:42> and <a:spin:43>');
});

test('a press of a copy is held as the emoji it copies', () => {
  expect(heldEmoji('👍', undefined, [])).toBe('👍');
  expect(heldEmoji('<:imp:42>', undefined, [])).toBe('<:imp:42>');
  expect(heldEmoji('<:rx_900:901>', { name: 'pog', animated: false }, [])).toBe('<:pog:900>');
  expect(heldEmoji('<a:rx_900:901>', { name: 'spin', animated: true }, [])).toBe('<a:spin:900>');
  // As it is held already, whatever the copy was named since.
  expect(heldEmoji('<:rx_900:901>', { name: 'pog', animated: false }, ['👍', '<:poggers:900>'])).toBe('<:poggers:900>');
  expect(heldEmoji('<:rx_900:901>', { name: null, animated: false }, [])).toBe('<:rx_900:901>');
});
