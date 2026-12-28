import { describe, expect, test } from 'bun:test';
import { isPacked, pack, unpack } from '@clocktower/pack';
import { addNote, addReminder, addSeats, newGame, setCharacter } from '../src/game/reduce';
import { loadState, stateOf } from '../src/game/state';
import { EXAMPLE } from '../scripts/example-pack';
import { ct } from './packs';

const played = () => {
  let game = addSeats(newGame('Friday', ct), ['Ada', 'Ben']);
  game = setCharacter(game, game.seats[0]!.id, 'imp');
  game = addReminder(game, game.seats[1]!.id, { character: 'poisoner', text: 'Poisoned' });
  return addNote(game, 'Ben is the Drunk — “é”');
};

describe('packing', () => {
  test('what is packed comes back, in nothing but URL-safe characters', async () => {
    const value = { text: 'Ünïcode — “quotes”', list: [1, 2, { deep: true }], long: 'x'.repeat(5000) };
    const packed = await pack(value);
    expect(packed).toMatch(/^grim1\.[A-Za-z0-9_-]+$/);
    expect(isPacked(packed)).toBe(true);
    expect(packed.length).toBeLessThan(400);
    expect(await unpack(`  ${packed}\n`)).toEqual(value);
  });

  test('plain JSON is read too, and anything else is refused', async () => {
    expect(await unpack('{"a":1}')).toEqual({ a: 1 });
    expect(await unpack('grim1.not-deflate')).toBeNull();
    expect(await unpack('hello')).toBeNull();
    expect(await unpack('{broken')).toBeNull();
    expect(await unpack('')).toBeNull();
  });
});

describe('a gamestate', () => {
  test('carries the table and not where the game was kept', () => {
    const state = stateOf(played());
    expect(Object.keys(state.game).sort()).toEqual([
      'background',
      'bag',
      'bluffs',
      'name',
      'night',
      'notes',
      'npcs',
      'pack',
      'script',
      'seats',
    ]);
  });

  test('is laid over another game, which stays the game it was', async () => {
    const source = played();
    const target = { ...newGame('Mine', ct), grimShown: false };
    const loaded = loadState(target, await unpack(await pack(stateOf(source))))!;
    expect(loaded.id).toBe(target.id);
    expect(loaded.name).toBe('Mine');
    expect(loaded.grimShown).toBe(false);
    expect(loaded.seats).toEqual(source.seats);
    expect(loaded.notes).toEqual(source.notes);
  });

  test('a state says which rulepack it is a game of, and one that does not is of Clocktower', () => {
    const away = stateOf(newGame('Away', EXAMPLE));
    expect(away.game.pack).toBe('harbour-lights');
    // Laid over a game of another pack, the game becomes one of the state's.
    expect(loadState(newGame('Mine', ct), away)!.pack).toBe('harbour-lights');
    const bare: Record<string, unknown> = { ...stateOf(played()).game };
    delete bare['pack'];
    expect(loadState(newGame('Mine', EXAMPLE), { format: 'grimoire.state', version: 1, game: bare })!.pack).toBe(
      'clocktower',
    );
  });

  test('a kept picture stays behind; an address goes along; a load does not lose the one here', () => {
    const kept = { ...played(), background: { kind: 'asset' as const, id: 'abc' } };
    const linked = { ...played(), background: { kind: 'url' as const, url: 'https://example.com/a.png' } };
    expect(stateOf(kept).game.background).toBeNull();
    expect(stateOf(linked).game.background).toEqual(linked.background);
    expect(loadState(kept, stateOf(played()))!.background).toEqual(kept.background);
    expect(loadState(kept, stateOf(linked))!.background).toEqual(linked.background);
  });

  test('a whole exported game is read as one, and what is not a game is refused', () => {
    const source = played();
    expect(loadState(newGame('Mine', ct), JSON.parse(JSON.stringify(source)))!.seats).toEqual(source.seats);
    expect(loadState(newGame('Mine', ct), { format: 'grimoire.state', game: {} })).toBeNull();
    expect(loadState(newGame('Mine', ct), { format: 'grimoire.folder', games: [] })).toBeNull();
    expect(loadState(newGame('Mine', ct), null)).toBeNull();
  });
});
