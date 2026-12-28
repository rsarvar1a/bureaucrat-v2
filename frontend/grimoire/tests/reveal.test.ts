import { describe, expect, test } from 'bun:test';
import { ct } from './packs';
import {
  addReminder,
  addSeats,
  clearTable,
  moveReminder,
  newGame,
  reviveGame,
  setCharacter,
  setLife,
} from '../src/game/reduce';
import {
  enterReveal,
  flip,
  isFaceUp,
  leaveReveal,
  maySteps,
  onSurface,
  onTable,
  restartReveal,
  turnUp,
  revealing,
  setResult,
  surfaceOf,
  tableOf,
} from '../src/game/reveal';
import type { Game } from '../src/game/types';

const table = (): Game => {
  let game = addSeats(newGame('Test', ct), ['Ada', 'Ben', 'Cy']);
  const [a, b, c] = game.seats.map((seat) => seat.id) as [string, string, string];
  game = setCharacter(game, a, 'imp');
  game = setCharacter(game, b, 'washerwoman');
  game = setCharacter(game, c, 'drunk');
  game = setLife(game, b, 'dead');
  return addReminder(game, a, { character: 'poisoner', text: 'Poisoned' });
};

describe('entering and leaving', () => {
  test('a reveal begins with every token down, the true ones, and no reminders', () => {
    const game = enterReveal(table());
    expect(revealing(game)).toBe(true);
    const faces = Object.values(game.reveal!.seats);
    expect(faces.map((face) => face.character)).toEqual(['imp', 'washerwoman', 'drunk']);
    expect(faces.every((face) => !face.shown && face.reminders.length === 0)).toBe(true);
    expect(game.reveal!.result).toBeNull();
  });

  test('leaving keeps it, and coming back finds it as it was', () => {
    let game = enterReveal(table());
    const first = game.seats[0]!.id;
    game = leaveReveal(flip(game, first));
    expect(revealing(game)).toBe(false);
    expect(tableOf(game)).toBe(game);
    game = enterReveal(game);
    expect(isFaceUp(game, first)).toBe(true);
  });

  test('starting over turns everything down again', () => {
    let game = enterReveal(table());
    game = setResult(flip(game, game.seats[0]!.id), 'evil');
    game = restartReveal(game);
    expect(Object.values(game.reveal!.seats).some((face) => face.shown)).toBe(false);
    expect(game.reveal!.result).toBeNull();
  });

  test('clearing the grimoire ends the reveal', () => {
    expect(clearTable(enterReveal(table())).reveal).toBeNull();
  });
});

describe('the reveal is a table of its own', () => {
  test("nobody is dead on it and the game's reminders are not there", () => {
    const surface = surfaceOf(enterReveal(table()));
    expect(surface.seats.every((seat) => !seat.dead && seat.reminders.length === 0)).toBe(true);
  });

  test('a token changed there is not changed in the game', () => {
    const before = enterReveal(table());
    const seat = before.seats[1]!.id;
    const after = onTable((g) => setCharacter(g, seat, 'spy'))(before);
    expect(after.seats).toBe(before.seats);
    expect(after.reveal!.seats[seat]!.character).toBe('spy');
    expect(tableOf(after).seats[1]!.character).toBe('spy');
  });

  test("reminders are added and moved there by the game's own changes", () => {
    let game = enterReveal(table());
    const [a, b] = game.seats.map((seat) => seat.id) as [string, string];
    game = onSurface(game, (g) => addReminder(g, a, { character: null, text: 'Was the Drunk' }));
    const id = game.reveal!.seats[a]!.reminders[0]!.id;
    game = onSurface(game, (g) => moveReminder(g, a, id, b, 0));
    expect(game.reveal!.seats[a]!.reminders).toEqual([]);
    expect(game.reveal!.seats[b]!.reminders.map((r) => r.text)).toEqual(['Was the Drunk']);
    expect(game.seats[0]!.reminders.map((r) => r.text)).toEqual(['Poisoned']);
  });

  test('a change that changes nothing is not one', () => {
    const game = enterReveal(table());
    expect(onSurface(game, (g) => g)).toBe(game);
  });

  test('out of the reveal a change lands on the game', () => {
    const game = leaveReveal(enterReveal(table()));
    const seat = game.seats[1]!.id;
    expect(onTable((g) => setCharacter(g, seat, 'spy'))(game).seats[1]!.character).toBe('spy');
  });

  test('a seat that sat down after the reveal began is its true self, face down', () => {
    const game = addSeats(enterReveal(table()), ['Dee']);
    const late = game.seats[3]!.id;
    expect(isFaceUp(game, late)).toBe(false);
    expect(isFaceUp(flip(game, late), late)).toBe(true);
  });
});

describe('flipping and the result', () => {
  test('a token turns over and back', () => {
    const game = enterReveal(table());
    const seat = game.seats[0]!.id;
    const up = flip(game, seat);
    expect(isFaceUp(up, seat)).toBe(true);
    expect(flip(up, seat, true)).toBe(up);
    expect(isFaceUp(flip(up, seat), seat)).toBe(false);
  });

  test('a press brings a token up as what the seat holds in the game now', () => {
    let game = enterReveal(table());
    const [a, b] = game.seats.map((seat) => seat.id) as [string, string];
    // The game moved on after the reveal began, and the reveal had another token set under one.
    game = setCharacter(game, a, 'poisoner');
    game = onSurface(game, (g) => setCharacter(g, b, 'spy'));
    game = turnUp(turnUp(game, a), b);
    expect(
      tableOf(game)
        .seats.slice(0, 2)
        .map((seat) => seat.character),
    ).toEqual(['poisoner', 'washerwoman']);
    expect(turnUp(game, a)).toBe(game);
    // Turned by the box instead, a token set while down comes up as set.
    game = flip(
      onSurface(flip(game, b, false), (g) => setCharacter(g, b, 'spy')),
      b,
      true,
    );
    expect(tableOf(game).seats[1]!.character).toBe('spy');
  });

  test('the result is a side or nothing', () => {
    const game = enterReveal(table());
    expect(setResult(game, 'good').reveal!.result).toBe('good');
    expect(setResult(game, null)).toBe(game);
    expect(setResult(table(), 'good').reveal).toBeNull();
  });
});

describe('undo', () => {
  test('in the reveal it does not step back into the game', () => {
    const plain = table();
    const begun = enterReveal(plain);
    expect(maySteps(begun, plain)).toBe(false);
    expect(maySteps(flip(begun, begun.seats[0]!.id), begun)).toBe(true);
    expect(maySteps(plain, begun)).toBe(true);
    expect(maySteps(plain, undefined)).toBe(false);
  });
});

describe('storage', () => {
  test('a reveal survives being written and read', () => {
    let game = enterReveal(table());
    game = setResult(flip(game, game.seats[2]!.id), 'evil');
    expect(reviveGame(JSON.parse(JSON.stringify(game)))!.reveal).toEqual(game.reveal);
  });

  test('a game saved before there was one has none, and junk is dropped', () => {
    const old: Record<string, unknown> = { ...table() };
    delete old['reveal'];
    expect(reviveGame(old)!.reveal).toBeNull();
    expect(reviveGame({ ...old, reveal: 'yes' })!.reveal).toBeNull();
    const odd = reviveGame({ ...old, reveal: { on: true, result: 7, seats: { x: { shown: 1 }, y: null } } })!;
    expect(odd.reveal).toEqual({
      on: true,
      result: null,
      seats: { x: { character: null, alignment: null, shown: false, reminders: [] } },
    });
  });
});
