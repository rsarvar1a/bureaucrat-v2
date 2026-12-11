import { test, expect } from 'bun:test';
import { changes, marksOf, type Watched } from '../../../../impl/discord/games/feed/marks';

const game = (patch: Partial<Watched> = {}): Watched => ({
  state: 'running',
  phase: { kind: 'day', on: 2 },
  nominations: { on: 2, status: 'none' },
  published: 1000,
  ballots: [],
  whispers: [],
  bots: { rook: { participant: 'rook', seat: 's7', number: 7, lead: true, heads: [] } },
  ...patch,
});

const kinds = (before: Watched | null, after: Watched) =>
  changes(before ? marksOf(before) : {}, marksOf(after)).events.map((event) => event.kind);

test('a bot added to a game under way is told it joined and nothing of how the game got there', () => {
  const { events, set } = changes(
    {},
    marksOf(game({ bots: { rook: { participant: 'rook', seat: null, number: null, lead: false, heads: [] } } })),
  );
  expect(events).toEqual([{ kind: 'game.joined', audience: ['rook'], payload: {} }]);
  expect(set.map(([key]) => key).sort()).toEqual(['bot:rook', 'nominations', 'phase', 'published', 'state']);
});

test('nothing changed is nothing said', () => {
  expect(changes(marksOf(game()), marksOf(game()))).toEqual({ events: [], set: [], unset: [] });
});

test('being seated, moved and unseated are told to that bot alone', () => {
  const unseated = game({ bots: { rook: { participant: 'rook', seat: null, number: null, lead: false, heads: [] } } });
  const seated = changes(marksOf(unseated), marksOf(game())).events;
  expect(seated).toEqual([{ kind: 'seat.assigned', audience: ['rook'], payload: { seat: 's7', number: 7 } }]);

  const moved = game({ bots: { rook: { participant: 'rook', seat: 's7', number: 3, lead: true, heads: [] } } });
  expect(kinds(game(), moved)).toEqual(['seat.assigned']);
  expect(changes(marksOf(game()), marksOf(unseated)).events).toEqual([
    { kind: 'seat.released', audience: ['rook'], payload: { seat: 's7' } },
  ]);
});

test('a second bot joining says nothing to the first', () => {
  const two = game({
    bots: { ...game().bots, tom: { participant: 'tom', seat: null, number: null, lead: false, heads: [] } },
  });
  expect(changes(marksOf(game()), marksOf(two)).events).toEqual([
    { kind: 'game.joined', audience: ['tom'], payload: {} },
  ]);
});

test('a head joining the seat, or the lead changing, is a change to the hydra', () => {
  const shared = game({ bots: { rook: { participant: 'rook', seat: 's7', number: 7, lead: true, heads: ['111'] } } });
  expect(changes(marksOf(game()), marksOf(shared)).events).toEqual([
    { kind: 'hydra.changed', audience: ['rook'], payload: { lead: true, shared: true } },
  ]);
  const led = game({ bots: { rook: { participant: 'rook', seat: 's7', number: 7, lead: false, heads: ['111'] } } });
  expect(kinds(shared, led)).toEqual(['hydra.changed']);
});

test('the game starting, moving on and ending are told to everyone', () => {
  expect(kinds(game({ state: 'signups' }), game())).toEqual(['game.started']);
  expect(kinds(game(), game({ state: 'completed' }))).toEqual(['game.ended']);

  const night = game({ phase: { kind: 'night', on: 3 }, nominations: null });
  const moved = changes(marksOf(game()), marksOf(night)).events;
  expect(moved).toEqual([{ kind: 'phase.moved', payload: { phase: { kind: 'night', on: 3 } } }]);
});

test('nominations open and close; a new day with none open says only that it is day', () => {
  const open = game({ nominations: { on: 2, status: 'open' } });
  const closed = game({ nominations: { on: 2, status: 'closed' } });
  expect(kinds(game(), open)).toEqual(['nominations.opened']);
  expect(kinds(open, closed)).toEqual(['nominations.closed']);
  expect(kinds(closed, open)).toEqual(['nominations.opened']);

  const next = game({ phase: { kind: 'day', on: 3 }, nominations: { on: 3, status: 'none' } });
  expect(kinds(game({ phase: { kind: 'night', on: 3 }, nominations: null }), next)).toEqual(['phase.moved']);
});

test('a publish is told', () => {
  expect(kinds(game(), game({ published: 2000 }))).toEqual(['seating.published']);
});

test('a bot that left has its mark forgotten', () => {
  const { events, unset } = changes(marksOf(game()), marksOf(game({ bots: {} })));
  expect(events).toEqual([]);
  expect(unset).toEqual(['bot:rook']);
});

test('marks read back from the database, with their keys in its order, are the same marks', () => {
  const stored = JSON.parse(JSON.stringify(marksOf(game()))) as Record<string, unknown>;
  stored['phase'] = { on: 2, kind: 'day' };
  stored['bot:rook'] = { heads: [], lead: true, number: 7, seat: 's7', participant: 'rook' };
  const { events, set } = changes(stored, marksOf(game()));
  expect(events).toEqual([]);
  expect(set).toEqual([]);
});

test('a change of lead moves a bot to another row without it joining again', () => {
  const head = game({ bots: { rook: { participant: 'rook', seat: 's7', number: 7, lead: false, heads: ['111'] } } });
  const lead = game({ bots: { rook: { participant: 'ann', seat: 's7', number: 7, lead: true, heads: ['111'] } } });
  const { events } = changes(marksOf(head), marksOf(lead));
  expect(events).toEqual([{ kind: 'hydra.changed', audience: ['ann'], payload: { lead: true, shared: true } }]);
});
