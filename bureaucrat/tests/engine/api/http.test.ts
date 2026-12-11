import { test, expect } from 'bun:test';
import { ApiError, createRouter, json, matchPath, type Route } from '../../../engine/api/http';

const routes: Route<{ who: string }>[] = [
  { method: 'GET', pattern: '/v1/games', handler: async (_r, _p, ctx) => json({ who: ctx.who }) },
  { method: 'GET', pattern: '/v1/games/:game/events', handler: async (_r, params) => json(params) },
  {
    method: 'POST',
    pattern: '/v1/refuse',
    handler: async () => {
      throw new ApiError(409, 'over-budget', 'No whispers left.');
    },
  },
  {
    method: 'GET',
    pattern: '/v1/break',
    handler: async () => {
      throw new Error('secret detail');
    },
  },
];

const errors: unknown[] = [];
const router = createRouter(routes, (error) => errors.push(error));
const call = (method: string, path: string) => router(new Request(`http://bot${path}`, { method }), { who: 'rook' });

test('a path matches segment by segment and names its parameters', () => {
  expect(matchPath('/v1/games/:game/events', '/v1/games/abc/events')).toEqual({ game: 'abc' });
  expect(matchPath('/v1/games/:game', '/v1/games/abc/events')).toBeNull();
  expect(matchPath('/v1/games', '/v1/games/')).toEqual({});
  expect(matchPath('/v1/games', '/v2/games')).toBeNull();
});

test('a request reaches its handler with the context and parameters', async () => {
  expect(await (await call('GET', '/v1/games')).json()).toEqual({ who: 'rook' });
  expect(await (await call('GET', '/v1/games/g1/events?after=3')).json()).toEqual({ game: 'g1' });
});

test('an unknown path is a 404 and a known one with the wrong method a 405', async () => {
  expect((await call('GET', '/v1/nothing')).status).toBe(404);
  const wrong = await call('POST', '/v1/games');
  expect(wrong.status).toBe(405);
  expect(await wrong.json()).toMatchObject({ error: { code: 'method-not-allowed' } });
});

test('a refusal goes out with its status and code', async () => {
  const response = await call('POST', '/v1/refuse');
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: { code: 'over-budget', message: 'No whispers left.' } });
});

test('anything else thrown is reported and answered without its detail', async () => {
  const response = await call('GET', '/v1/break');
  expect(response.status).toBe(500);
  expect(JSON.stringify(await response.json())).not.toContain('secret');
  expect(errors).toHaveLength(1);
});

test('ids too large for a number go out as strings', async () => {
  expect(await json({ seq: 9007199254740993n }).text()).toBe('{"seq":"9007199254740993"}');
});
