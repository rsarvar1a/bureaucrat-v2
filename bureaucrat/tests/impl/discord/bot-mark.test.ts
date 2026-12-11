import { test, expect } from 'bun:test';
import type { SquareRow } from '../../../impl/discord/games/published';
import { masker } from '../../../impl/discord/views/games/hydra/mask';
import { seatName, who } from '../../../impl/discord/views/games/seating/render';

const PERSON = 553678340817551391n;
const BOT = 7n;

const row = (member: bigint | null, heads: bigint[] = [], nickname: string | null = null): SquareRow => ({
  seat: {
    seat: 4,
    nickname,
    state: 'alive',
    traveler: false,
    trueRole: null,
    trueAlignment: null,
    apparentRole: null,
    apparentAlignment: null,
  },
  member,
  heads: heads.map((head) => ({ member: head })),
});

const names = { [String(PERSON)]: 'Ann', [String(BOT)]: 'Rook' };
const name = (member: bigint | null | undefined) => (member == null ? '' : `**${names[String(member)]}**`);

test('behind the mask a bot seat is marked only where the game says the town is told', () => {
  const told = masker('mask', true)(row(BOT, [], 'Crows'));
  const untold = masker('mask', false)(row(BOT, [], 'Crows'));
  expect(seatName(told, names)).toBe('Crows 🤖');
  expect(who(told, name)).toBe('**Crows** 🤖');
  expect(seatName(untold, names)).toBe('Crows');
  expect(who(untold, name)).toBe('**Crows**');
});

test('a seat a bot shares is marked too, and a person’s never is', () => {
  expect(masker('mask', true)(row(PERSON, [BOT])).bot).toBe(true);
  expect(masker('mask', true)(row(PERSON)).bot).toBeUndefined();
  expect(masker('mask', true)(row(null)).masked).toBeUndefined();
});

test('with names shown the mask changes nothing, and a bot alone in a seat is marked in a picker', () => {
  const shown = masker('names', true)(row(BOT));
  expect(shown.masked).toBeUndefined();
  expect(seatName(shown, names)).toBe('Rook 🤖');
  expect(seatName(row(PERSON), names)).toBe('Ann');
});
