import { expect, test } from 'bun:test';
import { grimoireState, isStateUpload, parseGameState, stateScript } from '../../../impl/discord/games/grimoire-state';
import { liveSeatPatch } from '../../../impl/discord/games/clocktower-live';
import type { SquareRow } from '../../../impl/discord/games/published';
import { OFFICIAL } from '../../../../frontend/shared/clocktower/characters';
import { pack, unpack } from '../../../../frontend/shared/clocktower/pack';
import { parseScript } from '../../../../frontend/shared/clocktower/parse';
import { stateSeats } from '../../../../frontend/shared/clocktower/state';

const row = (seat: number, over: Partial<SquareRow['seat']> = {}): SquareRow => ({
  member: BigInt(seat),
  seat: {
    seat,
    nickname: `P${seat}`,
    state: 'alive',
    traveler: false,
    trueRole: null,
    trueAlignment: null,
    apparentRole: null,
    apparentAlignment: null,
    ...over,
  },
});
const named = (r: SquareRow) => r.seat.nickname ?? `Seat ${r.seat.seat}`;
const tb = Object.entries(OFFICIAL)
  .filter(([, role]) => role.edition === 'tb')
  .map(([id]) => id);
const charactersOf = (script: unknown) => {
  const parsed = parseScript(script);
  return parsed.ok ? parsed.script.characters : [];
};

const rows = [
  row(1, { trueRole: 'Imp' }),
  row(2, { trueRole: 'Chef', trueAlignment: 'evil', state: 'dead' }),
  row(3, { trueRole: 'Scapegoat', traveler: true, trueAlignment: 'evil', state: 'spent' }),
  row(4),
];

test("a Storyteller is given every true role; the alignment is written only where it is not the role's own", () => {
  const { game } = grimoireState('Friday', rows, named, tb, charactersOf(tb), true);
  expect(game.name).toBe('Friday');
  expect(game.script).toEqual({ kind: 'edition', edition: 'tb' });
  expect(game.seats.map((s) => [s.name, s.character, s.alignment, s.dead, s.voteUsed])).toEqual([
    ['P1', 'imp', null, false, false],
    ['P2', 'chef', 'evil', true, false],
    ['P3', 'scapegoat', 'evil', true, true],
    ['P4', null, null, false, false],
  ]);
});

test('the town is given life states, and a role only for a Traveler', () => {
  const { game } = grimoireState('Friday', rows, named, tb, charactersOf(tb), false);
  expect(game.seats.map((s) => [s.character, s.alignment, s.dead])).toEqual([
    [null, null, false],
    [null, null, true],
    ['scapegoat', 'evil', true],
    [null, null, false],
  ]);
});

test('a script that is no edition goes as itself, and no script as the first edition', () => {
  const custom = [{ id: '_meta', name: 'Mine' }, 'chef', null, 'imp'];
  expect(stateScript(custom, charactersOf(custom))).toEqual({
    kind: 'custom',
    raw: [{ id: '_meta', name: 'Mine' }, 'chef', 'imp'],
    source: 'Bureaucrat',
  });
  expect(stateScript(null, null)).toEqual({ kind: 'edition', edition: 'tb' });
});

test('what goes out comes back through the pack as the same seats', async () => {
  const state = grimoireState('Friday', rows, named, tb, charactersOf(tb), true);
  const back = parseGameState(await unpack(await pack(state)));
  expect(back.ok).toBe(true);
  if (!back.ok) return;
  expect(back.seats).toEqual([
    { name: 'P1', role: 'imp', dead: false, voteless: false, token: null },
    { name: 'P2', role: 'chef', dead: true, voteless: false, token: 'evil' },
    { name: 'P3', role: 'scapegoat', dead: true, voteless: true, token: 'evil' },
    { name: 'P4', role: null, dead: false, voteless: false, token: null },
  ]);
  expect(liveSeatPatch(back.seats[1]!, charactersOf(tb))).toEqual({
    state: 'dead',
    trueRole: 'Chef',
    trueAlignment: 'evil',
    traveler: false,
  });
  expect(stateSeats(state)).toHaveLength(4);
});

test('a seat with no name is called by its place, and a vote is only spent by the dead', () => {
  const parsed = parseGameState({
    format: 'grimoire.state',
    game: {
      seats: [
        { name: '  ', voteUsed: true },
        { name: 'Ada', character: 'Fortune_Teller', dead: true, voteUsed: true },
      ],
    },
  });
  expect(parsed).toEqual({
    ok: true,
    seats: [
      { name: 'Seat 1', role: null, dead: false, voteless: false, token: null },
      { name: 'Ada', role: 'fortuneteller', dead: true, voteless: true, token: null },
    ],
  });
});

test('a clocktower.live state is still read, and anything else is refused', () => {
  const live = parseGameState({ players: [{ name: 'Ada', role: { id: 'imp' }, isDead: true }] });
  expect(live.ok && live.seats[0]).toEqual({ name: 'Ada', role: 'imp', dead: true, voteless: false, token: null });
  expect(parseGameState({ format: 'grimoire.state', game: { seats: [] } })).toEqual({
    ok: false,
    reason: 'the grimoire has no seats.',
  });
  expect(parseGameState({ format: 'grimoire.state' }).ok).toBe(false);
  expect(parseGameState({ hello: 1 })).toEqual({
    ok: false,
    reason: 'it is neither a grimoire nor a clocktower.live game state.',
  });
  expect(parseGameState({ players: [] }).ok).toBe(false);
});

test('a state may be uploaded as the grimoire saves it or as JSON', () => {
  expect(isStateUpload({ name: 'Friday.grimoire', contentType: null })).toBe(true);
  expect(isStateUpload({ name: 'state.json', contentType: null })).toBe(true);
  expect(isStateUpload({ name: 'blob', contentType: 'text/plain; charset=utf-8' })).toBe(true);
  expect(isStateUpload({ name: 'script.pdf', contentType: 'application/pdf' })).toBe(false);
});
