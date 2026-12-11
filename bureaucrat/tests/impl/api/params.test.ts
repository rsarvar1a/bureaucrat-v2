import { test, expect } from 'bun:test';
import { ApiError } from '../../../engine/api/http';
import { feedQuery, isUuid, MAX_LIMIT, MAX_WAIT, portOf } from '../../../impl/api/params';
import { mintToken, TOKEN_SHAPE } from '../../../impl/bots/tokens';

const query = (search: string) => feedQuery(new URL(`http://bot/v1/games/g/events${search}`));

test('a bare request reads from the start and does not wait', () => {
  expect(query('')).toEqual({ after: 0n, wait: 0, limit: 100 });
});

test('the cursor, wait and limit are read, and the last two are capped', () => {
  expect(query('?after=1042&wait=20&limit=5')).toEqual({ after: 1042n, wait: 20, limit: 5 });
  expect(query('?wait=600').wait).toBe(MAX_WAIT);
  expect(query('?limit=100000').limit).toBe(MAX_LIMIT);
  expect(query('?limit=0').limit).toBe(1);
});

test('anything that is not a number is refused, not guessed at', () => {
  for (const search of ['?after=abc', '?after=-1', '?wait=soon', '?limit=1.5', '?after=1;drop']) {
    expect(() => query(search), search).toThrow(ApiError);
  }
});

test('only a uuid is looked up as a game', () => {
  expect(isUuid('0b6f1c2e-1111-4222-8333-444455556666')).toBe(true);
  expect(isUuid('games')).toBe(false);
  expect(isUuid("0b6f1c2e-1111-4222-8333-444455556666' or 1=1")).toBe(false);
});

test('the interface is off unless the port is one', () => {
  expect(portOf({})).toBeNull();
  expect(portOf({ API_PORT: '' })).toBeNull();
  expect(portOf({ API_PORT: 'yes' })).toBeNull();
  expect(portOf({ API_PORT: '70000' })).toBeNull();
  expect(portOf({ API_PORT: '8787' })).toBe(8787);
});

test('a minted token has the shape the door checks before asking the database', () => {
  for (let i = 0; i < 20; i += 1) expect(TOKEN_SHAPE.test(mintToken().token)).toBe(true);
  expect(TOKEN_SHAPE.test('bur_short')).toBe(false);
  expect(TOKEN_SHAPE.test(`${mintToken().token} `)).toBe(false);
});
